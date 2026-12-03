import { TRANSACTION_STATUS } from '../../../shared/constants/transactionStatus';
import { createClientId } from '../../../shared/utils/id';
import { nowAsBusinessDateTime } from '../../../shared/utils/date';
import type { Person } from '../../persons/types/person.types';
import type { Product } from '../../products/types/product.types';
import { getSellableUnit } from '../../products/utils/productPresentation';
import { VOUCHER_TYPE } from '../constants/saleOptions';
import type { PaymentMethod, Sale, SaleDraftLine, SaleRequest, SalesChannel } from '../types/sale.types';
import { calculateLineSubtotal, calculateSaleTotals, resolveVoucherType } from './saleCalculations';

export interface LineInput {
  quantity: string;
  discount: string;
}

export interface LineInputErrors {
  product?: string;
  quantity?: string;
  discount?: string;
}

export type LineResult = { ok: true; line: SaleDraftLine } | { ok: false; errors: LineInputErrors };

/** Validates the item picker and builds a draft line with a stable client id. */
export function buildSaleLine(product: Product | undefined, input: LineInput): LineResult {
  const errors: LineInputErrors = {};
  const unit = product ? getSellableUnit(product) : null;
  if (!product) errors.product = 'Selecciona un producto.';
  else if (!unit) errors.product = 'El producto no tiene presentación, lote o precio disponible.';

  const quantity = Number(input.quantity);
  if (!Number.isInteger(quantity) || quantity < 1) errors.quantity = 'La cantidad debe ser un entero mayor a 0.';

  const discount = input.discount.trim() === '' ? 0 : Number(input.discount);
  if (!Number.isFinite(discount) || discount < 0) errors.discount = 'El descuento no puede ser negativo.';

  if (unit && !errors.quantity && !errors.discount && discount > quantity * unit.unitPrice) {
    errors.discount = 'El descuento no puede superar el importe de la línea.';
  }

  if (!product || !unit || Object.keys(errors).length > 0) return { ok: false, errors };

  return {
    ok: true,
    line: {
      lineId: createClientId('sale-line'),
      productName: product.name,
      quantity,
      unitPrice: unit.unitPrice,
      itemDiscount: discount,
      subtotal: calculateLineSubtotal(quantity, unit.unitPrice, discount),
      mongoIdProduct: unit.productId,
      mongoIdPresentation: unit.presentationId,
    },
  };
}

export interface SaleDraft {
  customer: Person | undefined;
  channel: SalesChannel;
  paymentMethod: PaymentMethod;
  notes: string;
  lines: SaleDraftLine[];
  sellerId: string;
  /** true = collected now (PAID); false = pending payment, which keeps the sale editable. */
  paidNow: boolean;
}

export interface SaleDraftErrors {
  customer?: string;
  lines?: string;
}

export function validateSaleDraft(draft: SaleDraft): SaleDraftErrors {
  const errors: SaleDraftErrors = {};
  if (!draft.customer) errors.customer = 'Selecciona el cliente comprador.';
  if (draft.lines.length === 0) errors.lines = 'Agrega al menos un producto a la venta.';
  return errors;
}

/** Converts a validated draft into the `POST /sales` payload. */
export function toSaleRequest(draft: SaleDraft & { customer: Person }): SaleRequest {
  const voucherType = resolveVoucherType(draft.customer.documentType);
  const totals = calculateSaleTotals(draft.lines);
  return {
    saleDate: nowAsBusinessDateTime(),
    voucherType,
    paymentMethod: draft.paymentMethod,
    salesChannel: draft.channel,
    ...totals,
    status: draft.paidNow ? TRANSACTION_STATUS.paid : TRANSACTION_STATUS.pending,
    mongoIdCustomer: draft.customer.id,
    mongoIdUser: draft.sellerId,
    notes: draft.notes.trim() || undefined,
    details: draft.lines.map(({ lineId: _lineId, productName: _productName, ...detail }) => detail),
  };
}

/** Header fields that can change on a pending sale; the lines are immutable once registered. */
export interface SaleHeaderChanges {
  paymentMethod: PaymentMethod;
  salesChannel: SalesChannel;
  notes: string;
}

/** Longest note a sale accepts (same limit as `SaleDTO.notes` in the backend). */
export const SALE_NOTES_MAX_LENGTH = 200;

export type SaleHeaderChangeErrors = Partial<Record<keyof SaleHeaderChanges, string>>;

/** Validates the editable header of a pending sale; returns one message per invalid field. */
export function validateSaleHeaderChanges(changes: SaleHeaderChanges): SaleHeaderChangeErrors {
  const errors: SaleHeaderChangeErrors = {};
  if (changes.notes.trim().length > SALE_NOTES_MAX_LENGTH) {
    errors.notes = `Las notas no pueden superar los ${SALE_NOTES_MAX_LENGTH} caracteres.`;
  }
  return errors;
}

/**
 * Builds the `PUT /sales/{id}` payload: the stored sale with the edited header fields. The details
 * are sent back unchanged because the backend rejects any change to registered lines.
 */
export function toSaleUpdateRequest(sale: Sale, changes: SaleHeaderChanges): SaleRequest {
  return {
    saleDate: sale.saleDate ?? nowAsBusinessDateTime(),
    invoiceNumber: sale.invoiceNumber,
    voucherType: sale.voucherType ?? VOUCHER_TYPE.receipt,
    paymentMethod: changes.paymentMethod,
    subtotal: sale.subtotal,
    discount: sale.discount,
    igv: sale.igv,
    total: sale.total,
    status: sale.status,
    notes: changes.notes.trim() || undefined,
    salesChannel: changes.salesChannel,
    mongoIdCustomer: sale.mongoIdCustomer,
    mongoIdUser: sale.mongoIdUser,
    details: sale.details.map((detail) => ({
      quantity: detail.quantity,
      unitPrice: detail.unitPrice,
      itemDiscount: detail.itemDiscount,
      subtotal: detail.subtotal,
      mongoIdProduct: detail.mongoIdProduct,
      mongoIdPresentation: detail.mongoIdPresentation,
      mongoIdBatch: detail.mongoIdBatch,
    })),
  };
}
