import { TRANSACTION_STATUS } from '../../../shared/constants/transactionStatus';
import { nowAsBusinessDateTime, todayBusinessDateKey } from '../../../shared/utils/date';
import { createClientId } from '../../../shared/utils/id';
import { calculateTotals, roundMoney, sumBy } from '../../../shared/utils/money';
import type { Product } from '../../products/types/product.types';
import { getPrimaryPresentation, getReceivableBatches } from '../../products/utils/productPresentation';
import type { ProductBatch } from '../../products/types/product.types';
import type { Purchase, PurchaseDraftLine, PurchaseRequest } from '../types/purchase.types';

/** Backend pattern for supplier voucher numbers, e.g. `F001-000123`. */
export const INVOICE_NUMBER_PATTERN = /^[A-Za-z0-9]{2,5}-\d{1,8}$/;

export interface PurchaseHeaderValues {
  invoiceNumber: string;
  supplierId: string;
  expectedDeliveryDate: string;
  notes: string;
}

export type PurchaseHeaderErrors = Partial<Record<keyof PurchaseHeaderValues | 'lines', string>>;

/** Value of the batch picker that registers a new batch with the purchase. */
export const NEW_BATCH_CHOICE = 'new';

export interface PurchaseLineInput {
  quantity: string;
  unitPrice: string;
  /** Existing batch id, NEW_BATCH_CHOICE, or '' for the default choice. */
  batchChoice: string;
  batchNumber: string;
  manufactureDate: string;
  expirationDate: string;
}

export interface PurchaseLineErrors {
  product?: string;
  quantity?: string;
  unitPrice?: string;
  batchNumber?: string;
  manufactureDate?: string;
  expirationDate?: string;
}

export const EMPTY_PURCHASE_LINE: PurchaseLineInput = {
  quantity: '1', unitPrice: '', batchChoice: '', batchNumber: '', manufactureDate: '', expirationDate: '',
};

/** The picked batch when it can still receive units; otherwise the first one, or a new batch. */
export function resolveBatchChoice(receivable: readonly ProductBatch[], choice: string): string {
  if (choice === NEW_BATCH_CHOICE || receivable.some((batch) => batch._id === choice)) return choice;
  return receivable[0]?._id ?? NEW_BATCH_CHOICE;
}

export const EMPTY_PURCHASE_HEADER: PurchaseHeaderValues = {
  invoiceNumber: '',
  supplierId: '',
  expectedDeliveryDate: '',
  notes: '',
};

export type PurchaseLineResult = { ok: true; line: PurchaseDraftLine } | { ok: false; errors: PurchaseLineErrors };

/**
 * Validates the product picker and builds a purchase line with a stable id. Units go into an active,
 * unexpired batch or into a new batch that the backend creates with the purchase.
 */
export function buildPurchaseLine(
  product: Product | undefined,
  input: PurchaseLineInput,
  today: string = todayBusinessDateKey(),
): PurchaseLineResult {
  const errors: PurchaseLineErrors = {};
  const presentationId = product ? getPrimaryPresentation(product)?._id : undefined;
  if (!product) errors.product = 'Selecciona un producto.';
  else if (!presentationId) errors.product = 'El producto no tiene una presentación donde ingresar stock.';
  const receivable = product ? getReceivableBatches(product, today) : [];
  const choice = resolveBatchChoice(receivable, input.batchChoice);
  if (choice === NEW_BATCH_CHOICE) Object.assign(errors, validateNewBatch(input, today));

  const quantity = Number(input.quantity);
  if (!Number.isInteger(quantity) || quantity < 1) errors.quantity = 'La cantidad debe ser un entero mayor a 0.';

  const unitPrice = Number(input.unitPrice);
  if (!input.unitPrice.trim() || !Number.isFinite(unitPrice) || unitPrice <= 0) {
    errors.unitPrice = 'El costo unitario debe ser mayor a 0.';
  }

  if (!product || !presentationId || Object.keys(errors).length > 0) return { ok: false, errors };

  const existing = receivable.find((batch) => batch._id === choice);
  return {
    ok: true,
    line: {
      lineId: createClientId('purchase-line'),
      productName: product.name,
      quantity,
      unitPrice,
      subtotal: roundMoney(quantity * unitPrice),
      mongoIdProduct: product.id,
      mongoIdPresentation: presentationId,
      ...(existing
        ? { mongoIdBatch: existing._id, batchLabel: existing.batch_number ?? existing._id ?? '' }
        : {
            newBatch: {
              batchNumber: input.batchNumber.trim(),
              manufactureDate: input.manufactureDate || undefined,
              expirationDate: input.expirationDate,
            },
            batchLabel: `${input.batchNumber.trim()} (nuevo)`,
          }),
    },
  };
}

function validateNewBatch(input: PurchaseLineInput, today: string): PurchaseLineErrors {
  const errors: PurchaseLineErrors = {};
  if (!input.batchNumber.trim()) errors.batchNumber = 'Indica el número del lote.';
  if (!input.expirationDate) errors.expirationDate = 'Indica el vencimiento del lote.';
  else if (input.expirationDate <= today) errors.expirationDate = 'El vencimiento debe ser posterior a hoy.';
  if (input.manufactureDate && input.expirationDate && input.manufactureDate > input.expirationDate) {
    errors.manufactureDate = 'La fabricación no puede ser posterior al vencimiento.';
  }
  return errors;
}

/** Validates header fields and lines; returns one message per invalid field. */
export function validatePurchaseDraft(
  header: PurchaseHeaderValues,
  lines: readonly PurchaseDraftLine[],
  today: string = todayBusinessDateKey(),
): PurchaseHeaderErrors {
  const errors: PurchaseHeaderErrors = {};
  if (!INVOICE_NUMBER_PATTERN.test(header.invoiceNumber.trim())) {
    errors.invoiceNumber = 'Usa el formato SERIE-NÚMERO, por ejemplo F001-000123.';
  }
  if (!header.supplierId) errors.supplierId = 'Selecciona el proveedor.';
  if (header.expectedDeliveryDate && header.expectedDeliveryDate < today) {
    errors.expectedDeliveryDate = 'La fecha de entrega no puede ser anterior a hoy.';
  }
  if (lines.length === 0) errors.lines = 'Agrega al menos un producto a la compra.';
  return errors;
}

export function calculatePurchaseTotals(lines: readonly PurchaseDraftLine[]) {
  return calculateTotals(sumBy(lines, (line) => line.subtotal));
}

export function toPurchaseRequest(
  header: PurchaseHeaderValues,
  lines: readonly PurchaseDraftLine[],
  userId: string,
  now: string = nowAsBusinessDateTime(),
): PurchaseRequest {
  // The backend rejects an expected delivery earlier than the purchase moment, so "today" uses
  // the purchase timestamp itself instead of today's midnight.
  const expectedDeliveryDate = !header.expectedDeliveryDate
    ? undefined
    : header.expectedDeliveryDate === now.slice(0, 10) ? now : `${header.expectedDeliveryDate}T00:00:00`;
  return {
    purchaseDate: now,
    invoiceNumber: header.invoiceNumber.trim().toUpperCase(),
    expectedDeliveryDate,
    ...calculatePurchaseTotals(lines),
    notes: header.notes.trim() || undefined,
    mongoIdSupplier: header.supplierId,
    mongoIdUser: userId,
    details: lines.map(({ lineId: _lineId, productName: _productName, batchLabel: _batchLabel, ...detail }) => detail),
  };
}

/** Header fields that can change on a registered purchase; its lines are immutable. */
export interface PurchaseHeaderChanges {
  invoiceNumber: string;
  expectedDeliveryDate: string;
  notes: string;
  confirmReception: boolean;
}

export type PurchaseHeaderChangeErrors = Partial<Record<'invoiceNumber' | 'expectedDeliveryDate', string>>;

export function validatePurchaseHeaderChanges(purchase: Purchase, changes: PurchaseHeaderChanges): PurchaseHeaderChangeErrors {
  const errors: PurchaseHeaderChangeErrors = {};
  if (!INVOICE_NUMBER_PATTERN.test(changes.invoiceNumber.trim())) {
    errors.invoiceNumber = 'Usa el formato SERIE-NÚMERO, por ejemplo F001-000123.';
  }
  const purchaseDay = purchase.purchaseDate?.slice(0, 10);
  if (changes.expectedDeliveryDate && purchaseDay && changes.expectedDeliveryDate < purchaseDay) {
    errors.expectedDeliveryDate = 'La fecha de entrega no puede ser anterior a la fecha de la compra.';
  }
  return errors;
}

/**
 * Builds the `PUT /purchases/{id}` payload: the stored purchase with the edited header. Lines are
 * sent back unchanged (backend rule). Confirming the reception moves a PENDING purchase to PAID.
 */
export function toPurchaseUpdateRequest(purchase: Purchase, changes: PurchaseHeaderChanges): PurchaseRequest {
  const purchaseDate = purchase.purchaseDate ?? nowAsBusinessDateTime();
  const expectedDeliveryDate = !changes.expectedDeliveryDate
    ? undefined
    : changes.expectedDeliveryDate === purchaseDate.slice(0, 10) ? purchaseDate : `${changes.expectedDeliveryDate}T00:00:00`;
  return {
    purchaseDate,
    invoiceNumber: changes.invoiceNumber.trim().toUpperCase(),
    expectedDeliveryDate,
    subtotal: purchase.subtotal,
    igv: purchase.igv,
    total: purchase.total,
    status: changes.confirmReception && purchase.status === TRANSACTION_STATUS.pending ? TRANSACTION_STATUS.paid : purchase.status,
    notes: changes.notes.trim() || undefined,
    mongoIdSupplier: purchase.mongoIdSupplier,
    mongoIdUser: purchase.mongoIdUser,
    details: purchase.details.map((detail) => ({
      quantity: detail.quantity,
      unitPrice: detail.unitPrice,
      subtotal: detail.subtotal,
      mongoIdProduct: detail.mongoIdProduct,
      mongoIdPresentation: detail.mongoIdPresentation,
      mongoIdBatch: detail.mongoIdBatch,
    })),
  };
}
