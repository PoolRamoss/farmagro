import { isRecord, readOptionalString } from '../../../shared/api/responseGuards';
import { TRANSACTION_STATUS } from '../../../shared/constants/transactionStatus';
import { nowAsBusinessDateTime } from '../../../shared/utils/date';
import { formatCurrency } from '../../../shared/utils/format';
import { calculateTotals, roundMoney } from '../../../shared/utils/money';
import type { AuthUser } from '../../auth/types/auth.types';
import { DELIVERY_TYPE } from '../../deliveries/types/delivery.types';
import type { Product } from '../../products/types/product.types';
import { getMaxLineQuantity, getProductPrice, getSellableUnit } from '../../products/utils/productPresentation';
import { PAYMENT_METHOD, SALES_CHANNEL } from '../../sales/constants/saleOptions';
import type { FulfillmentType, PaymentMethod, SaleRequest } from '../../sales/types/sale.types';
import { resolveVoucherType } from '../../sales/utils/saleCalculations';
import type { CartItem } from '../store/cartStore';

/** Router state passed to the account page after a successful order. */
export interface CheckoutNavigationState {
  placedOrder?: string;
}

/**
 * Reads the router state of the account page. `location.state` may hold anything (or nothing),
 * so `placedOrder` is only taken when the state is an object with a non-empty string in it.
 */
export function readCheckoutNavigationState(state: unknown): CheckoutNavigationState {
  return isRecord(state) ? { placedOrder: readOptionalString(state, 'placedOrder') } : {};
}

export type CheckoutResult = { ok: true; request: SaleRequest } | { ok: false; error: string };

/** How the customer receives and pays the order. */
export interface CheckoutOptions {
  fulfillment: FulfillmentType;
  address: string;
  ubigeoId: number | null;
  reference: string;
  paymentMethod: PaymentMethod;
}

export type CheckoutOptionErrors = Partial<Record<'address' | 'ubigeoId', string>>;

/** Payment methods offered online; cash is paid to the courier or at the store counter. */
/** How the order reaches the customer, as offered in the checkout. */
export const FULFILLMENT_OPTIONS: ReadonlyArray<{ value: FulfillmentType; label: string; hint: string }> = [
  { value: DELIVERY_TYPE.homeDelivery, label: 'Entrega a domicilio', hint: 'Programada para dentro de 2 días' },
  { value: DELIVERY_TYPE.pickup, label: 'Recojo en tienda', hint: 'Disponible desde mañana' },
];

/** Only a home delivery asks for the delivery address and reference. */
export function needsAddress(options: CheckoutOptions): boolean {
  return options.fulfillment === DELIVERY_TYPE.homeDelivery;
}

/**
 * The district field is shown for a home delivery, and also for a pickup while no district is chosen yet:
 * the backend needs a district for every order.
 */
export function needsDistrict(options: CheckoutOptions): boolean {
  return needsAddress(options) || options.ubigeoId === null;
}

export const CHECKOUT_PAYMENT_METHODS: ReadonlyArray<{ value: PaymentMethod; label: string }> = [
  { value: PAYMENT_METHOD.transfer, label: 'Transferencia bancaria' },
  { value: PAYMENT_METHOD.yape, label: 'Yape' },
  { value: PAYMENT_METHOD.plin, label: 'Plin' },
  { value: PAYMENT_METHOD.cash, label: 'Efectivo al recibir o recoger' },
];

/** Home delivery to the address registered in the customer's profile, paid by transfer. */
export function defaultCheckoutOptions(user: AuthUser | null): CheckoutOptions {
  return {
    fulfillment: DELIVERY_TYPE.homeDelivery,
    address: user?.customer?.address ?? '',
    ubigeoId: user?.customer?.ubigeoId ?? null,
    reference: '',
    paymentMethod: PAYMENT_METHOD.transfer,
  };
}

export function validateCheckoutOptions(options: CheckoutOptions): CheckoutOptionErrors {
  const errors: CheckoutOptionErrors = {};
  if (options.ubigeoId === null) errors.ubigeoId = 'Selecciona tu distrito.';
  if (needsAddress(options) && !options.address.trim()) errors.address = 'Indica la dirección de entrega.';
  return errors;
}

export interface CartReconciliation {
  items: CartItem[];
  changes: string[];
}

/**
 * Compares the stored cart with the current catalog (active products). The cart keeps a copy of each
 * product, so a price change, a deactivated product or a smaller batch would make the order fail;
 * instead the cart is updated and every change is explained before the customer confirms again.
 */
export function reconcileCart(items: readonly CartItem[], catalog: readonly Product[]): CartReconciliation {
  const catalogById = new Map(catalog.map((product) => [product.id, product]));
  const reconciled: CartItem[] = [];
  const changes: string[] = [];
  for (const item of items) {
    const current = catalogById.get(item.product.id);
    const currentPrice = current ? getProductPrice(current) : null;
    if (!current || currentPrice === null) {
      changes.push(`"${item.product.name}" ya no está disponible y se quitó del carrito.`);
      continue;
    }
    const previousPrice = getProductPrice(item.product);
    if (previousPrice !== currentPrice) {
      changes.push(`El precio de "${current.name}" cambió de ${formatCurrency(previousPrice ?? 0)} a ${formatCurrency(currentPrice)}.`);
    }
    const maxQuantity = getMaxLineQuantity(current);
    if (maxQuantity <= 0) {
      changes.push(`"${current.name}" se agotó y se quitó del carrito.`);
      continue;
    }
    if (item.quantity > maxQuantity) {
      changes.push(`Solo hay ${maxQuantity} unidades disponibles de "${current.name}"; se ajustó la cantidad.`);
    }
    reconciled.push({ product: current, quantity: Math.min(item.quantity, maxQuantity) });
  }
  return { items: reconciled, changes };
}

/**
 * Converts the cart into a pending web sale with its delivery, rejecting items that cannot be sold.
 * `sellerId` is the account the backend returned for online orders (see webSellerService).
 */
export function buildWebSaleRequest(
  items: readonly CartItem[],
  user: AuthUser,
  sellerId: string,
  options: CheckoutOptions = defaultCheckoutOptions(user),
): CheckoutResult {
  if (items.length === 0) return { ok: false, error: 'Tu carrito está vacío.' };

  const details: SaleRequest['details'] = [];
  for (const item of items) {
    const unit = getSellableUnit(item.product);
    if (!unit) {
      return { ok: false, error: `"${item.product.name}" no tiene stock o precio disponible. Quítalo del carrito para continuar.` };
    }
    details.push({
      quantity: item.quantity,
      unitPrice: unit.unitPrice,
      itemDiscount: 0,
      subtotal: roundMoney(unit.unitPrice * item.quantity),
      mongoIdProduct: unit.productId,
      mongoIdPresentation: unit.presentationId,
    });
  }

  const totals = calculateTotals(details.reduce((sum, detail) => sum + detail.subtotal, 0));
  // Same rule as the backend: RUC customers get an invoice (F001), everyone else a receipt (B001).
  const voucherType = resolveVoucherType(user.documentType);
  return {
    ok: true,
    request: {
      saleDate: nowAsBusinessDateTime(),
      voucherType,
      paymentMethod: options.paymentMethod,
      salesChannel: SALES_CHANNEL.web,
      ...totals,
      discount: 0,
      status: TRANSACTION_STATUS.pending,
      mongoIdCustomer: user.id,
      mongoIdUser: sellerId,
      notes: `Pedido web de ${user.firstNames} ${user.lastNames} (${user.email})`,
      details,
      delivery: options.ubigeoId === null ? undefined : {
        deliveryType: options.fulfillment,
        deliveryAddress: options.fulfillment === DELIVERY_TYPE.homeDelivery ? options.address.trim() : undefined,
        reference: options.reference.trim() || undefined,
        ubigeoId: options.ubigeoId,
      },
    },
  };
}
