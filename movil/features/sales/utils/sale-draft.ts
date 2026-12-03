import type { Person, PersonDocumentType } from '@/types/person.types';
import type { Batch, Presentation, Product } from '@/types/product.types';
import type { PaymentMethod, SaleRequest, SalesChannel, VoucherType } from '@/types/sale.types';
import { daysUntil, isValidBusinessDay, nowAsBusinessDateTime } from '@/utils/date';
import { calculateTotals, roundMoney, type SaleTotals } from '@/utils/money';

export interface CartLine {
  /** Presentation id: one line per presentation, so it is also a stable list key. */
  key: string;
  productId: string;
  productName: string;
  presentationId: string;
  presentationLabel: string;
  unitPrice: number;
  availableStock: number;
  quantity: number;
}

export interface SaleDraft {
  lines: CartLine[];
  customer: Person | null;
  saleDate: string;
  sellerId: string;
  paymentMethod: PaymentMethod;
  salesChannel: SalesChannel;
  discount: string;
  notes: string;
}

export interface SaleDraftErrors {
  lines?: string;
  customer?: string;
  saleDate?: string;
  discount?: string;
  seller?: string;
}


/** Active, unexpired batches with stock: the ones the backend can pick by FEFO. */
function getSellableBatches(presentation: Presentation, now: Date = new Date()): Batch[] {
  if (presentation.currentStock <= 0) return [];
  return presentation.batches.filter((batch) =>
    batch.active && batch.stock > 0 && (!batch.expirationDate || daysUntil(batch.expirationDate, now) >= 0));
}

/**
 * Most units one line can take: the backend serves a line from a single batch, so the cap is the
 * largest sellable batch (and never more than the presentation stock).
 */
function maxLineQuantity(presentation: Presentation): number {
  const largestBatch = Math.max(0, ...getSellableBatches(presentation).map((batch) => batch.stock));
  return Math.min(presentation.currentStock, largestBatch);
}

export function isSellable(presentation: Presentation): boolean {
  return presentation.active && presentation.salePrice > 0 && maxLineQuantity(presentation) > 0;
}

/** Adds one unit of `presentation`, merging with an existing line. Returns a new array. */
export function addToCart(lines: CartLine[], product: Product, presentation: Presentation): CartLine[] {
  const availableStock = maxLineQuantity(presentation);
  if (availableStock <= 0) return lines;
  if (lines.some((line) => line.key === presentation.id)) {
    return changeQuantity(lines, presentation.id, 1);
  }
  return [
    ...lines,
    {
      key: presentation.id,
      productId: product.id,
      productName: product.name,
      presentationId: presentation.id,
      presentationLabel: presentation.label,
      unitPrice: presentation.salePrice,
      availableStock,
      quantity: 1,
    },
  ];
}

export function changeQuantity(lines: CartLine[], key: string, delta: number): CartLine[] {
  return lines.map((line) =>
    line.key === key ? { ...line, quantity: Math.min(line.availableStock, Math.max(1, line.quantity + delta)) } : line,
  );
}

export function removeLine(lines: CartLine[], key: string): CartLine[] {
  return lines.filter((line) => line.key !== key);
}

export function lineSubtotal(line: CartLine): number {
  return roundMoney(line.unitPrice * line.quantity);
}

function parseDiscount(discount: string): number {
  const value = Number(discount.replace(',', '.'));
  return discount.trim() === '' || Number.isNaN(value) ? 0 : value;
}

export function calculateDraftTotals(draft: Pick<SaleDraft, 'lines' | 'discount'>): SaleTotals {
  const subtotal = draft.lines.reduce((sum, line) => sum + lineSubtotal(line), 0);
  return calculateTotals(subtotal, Math.max(0, parseDiscount(draft.discount)));
}

/** Splits a header discount over detail rows in cents so its sum matches the backend's item discount total. */
function allocateItemDiscounts(lines: readonly CartLine[], discount: number): number[] {
  if (lines.length === 0 || discount <= 0) return lines.map(() => 0);
  const lineCents = lines.map((line) => Math.round(lineSubtotal(line) * 100));
  const subtotalCents = lineCents.reduce((sum, amount) => sum + amount, 0);
  const discountCents = Math.min(Math.round(discount * 100), Math.max(0, subtotalCents - 1));
  if (subtotalCents <= 0 || discountCents <= 0) return lines.map(() => 0);

  const exactShares = lineCents.map((amount) => (discountCents * amount) / subtotalCents);
  const allocated = exactShares.map(Math.floor);
  let centsRemaining = discountCents - allocated.reduce((sum, amount) => sum + amount, 0);
  const remainderOrder = exactShares
    .map((share, index) => ({ index, remainder: share - allocated[index] }))
    .sort((left, right) => right.remainder - left.remainder);
  for (const { index } of remainderOrder) {
    if (centsRemaining === 0) break;
    if (allocated[index] < lineCents[index]) {
      allocated[index] += 1;
      centsRemaining -= 1;
    }
  }
  return allocated.map((amount) => amount / 100);
}

/** Companies (RUC) receive an invoice; individuals receive a receipt. */
export function resolveVoucherType(documentType: PersonDocumentType): VoucherType {
  return documentType === 'RUC' ? 'INVOICE' : 'RECEIPT';
}

export function validateSaleDraft(draft: SaleDraft): SaleDraftErrors {
  const errors: SaleDraftErrors = {};
  const invalidLine = draft.lines.find(
    (line) =>
      !Number.isInteger(line.quantity) || line.quantity < 1 || line.quantity > line.availableStock || line.unitPrice <= 0,
  );
  if (draft.lines.length === 0) errors.lines = 'Agrega al menos un producto.';
  else if (invalidLine && invalidLine.availableStock < 1) errors.lines = `${invalidLine.productName} ya no tiene stock disponible.`;
  else if (invalidLine) errors.lines = `Revisa la cantidad de ${invalidLine.productName}: debe ser entre 1 y ${invalidLine.availableStock}.`;
  if (!draft.customer) errors.customer = 'Selecciona un cliente.';
  if (!isValidBusinessDay(draft.saleDate)) errors.saleDate = 'Selecciona una fecha válida y que no sea futura.';
  if (!draft.sellerId) errors.seller = 'No se pudo identificar al vendedor. Vuelve a iniciar sesión.';
  const discount = parseDiscount(draft.discount);
  const { subtotal } = calculateDraftTotals({ lines: draft.lines, discount: '0' });
  if (!Number.isFinite(Number(draft.discount.replace(',', '.'))) || discount < 0) {
    errors.discount = 'El descuento debe ser un monto mayor o igual a 0.';
  } else if (discount >= subtotal && draft.lines.length > 0) {
    errors.discount = 'El descuento debe ser menor al subtotal.';
  }
  return errors;
}

/** Builds the POST /sales payload from a draft that already passed validateSaleDraft. */
export function toSaleRequest(draft: SaleDraft & { customer: Person }): SaleRequest {
  const voucherType = resolveVoucherType(draft.customer.documentType);
  const totals = calculateDraftTotals(draft);
  const itemDiscounts = allocateItemDiscounts(draft.lines, totals.discount);
  return {
    saleDate: `${draft.saleDate}T${nowAsBusinessDateTime().slice(11)}`,
    voucherType,
    paymentMethod: draft.paymentMethod,
    salesChannel: draft.salesChannel,
    ...totals,
    status: 'PENDING',
    notes: draft.notes.trim() || undefined,
    mongoIdCustomer: draft.customer.id,
    mongoIdUser: draft.sellerId,
    details: draft.lines.map((line, index) => ({
      mongoIdProduct: line.productId,
      mongoIdPresentation: line.presentationId,
      quantity: line.quantity,
      unitPrice: line.unitPrice,
      itemDiscount: itemDiscounts[index],
      subtotal: roundMoney(lineSubtotal(line) - itemDiscounts[index]),
    })),
  };
}
