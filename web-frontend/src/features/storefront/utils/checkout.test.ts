import { describe, expect, it } from 'vitest';
import type { AuthUser } from '../../auth/types/auth.types';
import type { Product } from '../../products/types/product.types';
import type { CartItem } from '../store/cartStore';
import {
  buildWebSaleRequest,
  defaultCheckoutOptions,
  needsAddress,
  needsDistrict,
  readCheckoutNavigationState,
  reconcileCart,
  validateCheckoutOptions,
} from './checkout';

const PRODUCT: Product = {
  id: 'PRD001',
  name: 'Glyphosate 480',
  brand: 'Bayer',
  description: 'Broad-spectrum systemic herbicide',
  categories: ['Herbicides'],
  status: true,
  presentations: [{ _id: 'PST001', label: 'Jug 1L', sale_price: 38, current_stock: 10, batches: [{ _id: 'LOT001', status: true }] }],
};

const ITEMS: CartItem[] = [{ product: PRODUCT, quantity: 2 }];
const SELLER_ID = 'PER002';

function customer(documentType: AuthUser['documentType']): AuthUser {
  return { id: 'PER006', firstNames: 'Ana', lastNames: 'Diaz', email: 'ana@mail.com', role: 'CLIENT', status: true, documentType };
}

describe('buildWebSaleRequest', () => {
  it('requests an invoice for customers registered with RUC and lets the backend number it', () => {
    const result = buildWebSaleRequest(ITEMS, customer('RUC'), SELLER_ID);

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.request.voucherType).toBe('INVOICE');
    expect(result.request.invoiceNumber).toBeUndefined();
    expect(result.request).toMatchObject({ subtotal: 76, igv: 13.68, total: 89.68, discount: 0, status: 'PENDING' });
    expect(result.request.mongoIdUser).toBe(SELLER_ID);
  });

  it('requests a receipt for DNI customers', () => {
    const result = buildWebSaleRequest(ITEMS, customer('DNI'), SELLER_ID);

    expect(result.ok && result.request.voucherType).toBe('RECEIPT');
  });

  it('rejects an empty cart', () => {
    expect(buildWebSaleRequest([], customer('DNI'), SELLER_ID)).toEqual({ ok: false, error: 'Tu carrito está vacío.' });
  });
});

describe('reconcileCart', () => {
  const stocked = (price: number, batches: Array<{ stock: number; expiration?: string }>): Product => ({
    ...PRODUCT,
    presentations: [{
      _id: 'PST001', label: 'Jug 1L', sale_price: price, current_stock: batches.reduce((sum, batch) => sum + batch.stock, 0),
      batches: batches.map((batch, index) => ({ _id: `LOT00${index + 1}`, status: true, batch_stock: batch.stock, expiration_date: batch.expiration })),
    }],
  });

  it('keeps an unchanged cart as it is', () => {
    const product = stocked(38, [{ stock: 10, expiration: '2099-01-01' }]);
    expect(reconcileCart([{ product, quantity: 2 }], [product])).toEqual({ items: [{ product, quantity: 2 }], changes: [] });
  });

  it('explains a new price, caps the quantity at the largest valid batch and drops unavailable products', () => {
    const cart: CartItem[] = [
      { product: stocked(38, [{ stock: 10, expiration: '2099-01-01' }]), quantity: 8 },
      { product: { ...PRODUCT, id: 'PRD002', name: 'Retired' }, quantity: 1 },
    ];
    const catalog = [stocked(40, [{ stock: 20, expiration: '2020-01-01' }, { stock: 5, expiration: '2099-01-01' }])];

    const { items, changes } = reconcileCart(cart, catalog);

    expect(items).toHaveLength(1);
    expect(items[0].quantity).toBe(5);
    expect(changes).toHaveLength(3);
    expect(changes.join(' ')).toMatch(/precio.*cambió/);
    expect(changes.join(' ')).toMatch(/Solo hay 5 unidades/);
    expect(changes.join(' ')).toMatch(/"Retired" ya no está disponible/);
  });
});

describe('checkout delivery and payment', () => {
  const user = { ...customer('DNI'), customer: { address: 'Av. Perfil 1', ubigeoId: 3 } };

  it('sends a home delivery to the profile address by default with the chosen payment method', () => {
    const options = { ...defaultCheckoutOptions(user), reference: ' Puerta verde ', paymentMethod: 'Yape' as const };
    const result = buildWebSaleRequest(ITEMS, user, SELLER_ID, options);
    if (!result.ok) throw new Error('expected a request');
    expect(result.request.paymentMethod).toBe('Yape');
    expect(result.request.delivery).toEqual({ deliveryType: 'Delivery', deliveryAddress: 'Av. Perfil 1', reference: 'Puerta verde', ubigeoId: 3 });
  });

  it('sends a store pickup without address', () => {
    const result = buildWebSaleRequest(ITEMS, user, SELLER_ID, { ...defaultCheckoutOptions(user), fulfillment: 'Pickup' });
    if (!result.ok) throw new Error('expected a request');
    expect(result.request.delivery).toEqual({ deliveryType: 'Pickup', ubigeoId: 3 });
  });

  it('shows the address only for a home delivery, and the district for a home delivery or while none is chosen', () => {
    const homeDelivery = defaultCheckoutOptions(user);
    const pickup = { ...homeDelivery, fulfillment: 'Pickup' as const };
    expect([needsAddress(homeDelivery), needsDistrict(homeDelivery)]).toEqual([true, true]);
    expect([needsAddress(pickup), needsDistrict(pickup)]).toEqual([false, false]);
    expect(needsDistrict({ ...pickup, ubigeoId: null })).toBe(true);
  });

  it('asks for the address of a home delivery and for the district', () => {
    expect(validateCheckoutOptions({ ...defaultCheckoutOptions(customer('DNI')), address: ' ' })).toEqual({
      ubigeoId: 'Selecciona tu distrito.',
      address: 'Indica la dirección de entrega.',
    });
    expect(validateCheckoutOptions({ ...defaultCheckoutOptions(user), fulfillment: 'Pickup', address: '' })).toEqual({});
  });
});

describe('readCheckoutNavigationState', () => {
  it('reads the invoice number of the order just placed', () => {
    expect(readCheckoutNavigationState({ placedOrder: 'B001-0042' })).toEqual({ placedOrder: 'B001-0042' });
  });

  it('ignores a missing state or a state that is not an object', () => {
    expect(readCheckoutNavigationState(null)).toEqual({});
    expect(readCheckoutNavigationState(undefined)).toEqual({});
    expect(readCheckoutNavigationState('B001-0042')).toEqual({});
    expect(readCheckoutNavigationState(['B001-0042'])).toEqual({});
  });

  it('ignores an order number that is missing, empty or not a string', () => {
    expect(readCheckoutNavigationState({}).placedOrder).toBeUndefined();
    expect(readCheckoutNavigationState({ placedOrder: '' }).placedOrder).toBeUndefined();
    expect(readCheckoutNavigationState({ placedOrder: 42 }).placedOrder).toBeUndefined();
  });
});
