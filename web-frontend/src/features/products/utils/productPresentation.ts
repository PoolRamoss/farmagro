import {
  isRecord,
  readBoolean,
  readNumber,
  readOptionalNumber,
  readOptionalString,
  readRecordArray,
  type UnknownRecord,
} from '../../../shared/api/responseGuards';
import { todayBusinessDateKey } from '../../../shared/utils/date';
import type { Product, ProductBatch, ProductPresentation, SellableUnit } from '../types/product.types';

function toBatch(record: UnknownRecord): ProductBatch {
  return {
    _id: readOptionalString(record, '_id') ?? readOptionalString(record, 'id'),
    batch_number: readOptionalString(record, 'batch_number'),
    batch_stock: readOptionalNumber(record, 'batch_stock'),
    expiration_date: readOptionalString(record, 'expiration_date'),
    status: readBoolean(record, 'status', true),
  };
}

/** Validates a raw presentation coming from the API instead of trusting its shape. */
export function toPresentation(value: unknown): ProductPresentation | null {
  if (!isRecord(value)) return null;
  const unit = isRecord(value.unit_of_measure) ? value.unit_of_measure : null;
  return {
    _id: readOptionalString(value, '_id') ?? readOptionalString(value, 'id'),
    label: readOptionalString(value, 'label'),
    content: readOptionalNumber(value, 'content'),
    unit_of_measure: unit
      ? { name: readOptionalString(unit, 'name'), abbreviation: readOptionalString(unit, 'abbreviation') }
      : undefined,
    sale_price: readOptionalNumber(value, 'sale_price'),
    current_stock: readOptionalNumber(value, 'current_stock'),
    barcode: readOptionalString(value, 'barcode'),
    mongo_id_supplier: readOptionalString(value, 'mongo_id_supplier'),
    status: readBoolean(value, 'status', true),
    batches: readRecordArray(value, 'batches').map(toBatch),
  };
}

export function getPrimaryPresentation(product: Product): ProductPresentation | undefined {
  return product.presentations.find((presentation) => presentation.status !== false) ?? product.presentations[0];
}

/**
 * Catalog price of the presentation that is sold (the primary one), so price and presentation
 * always match what the backend validates; the product-level price is only a fallback.
 */
export function getProductPrice(product: Product): number | null {
  const salePrice = getPrimaryPresentation(product)?.sale_price;
  if (typeof salePrice === 'number' && salePrice > 0) return salePrice;
  return typeof product.price === 'number' && product.price > 0 ? product.price : null;
}

export function getPresentationLabel(product: Product): string {
  return getPrimaryPresentation(product)?.label ?? '';
}

/**
 * Batches of the presentation that receives purchases (the primary one) that can still take units:
 * active and not expired. A purchase can also bring a new batch instead.
 */
export function getReceivableBatches(product: Product, today: string = todayBusinessDateKey()): ProductBatch[] {
  return (getPrimaryPresentation(product)?.batches ?? []).filter((batch) =>
    Boolean(batch._id) && batch.status !== false && (!batch.expiration_date || batch.expiration_date.slice(0, 10) >= today));
}

/**
 * Resolves the presentation and catalog price for a sale line. The batch is not chosen here:
 * the backend assigns the first-expiring batch that still has stock (FEFO).
 * Returns null when the product has no usable presentation or price.
 */
export function getSellableUnit(product: Product): SellableUnit | null {
  const presentation = getPrimaryPresentation(product);
  const unitPrice = getProductPrice(product);
  if (!presentation?._id || unitPrice === null) return null;
  return { productId: product.id, presentationId: presentation._id, unitPrice };
}

export function getAvailableStock(product: Product): number | null {
  const stock = getPrimaryPresentation(product)?.current_stock;
  return typeof stock === 'number' ? stock : null;
}

/**
 * Most units one sale line can take: the backend serves a line from a single batch (FEFO among
 * active, unexpired batches with stock), so the cap is the largest such batch of the sold presentation.
 */
export function getMaxLineQuantity(product: Product, today: string = todayBusinessDateKey()): number {
  const batches = getPrimaryPresentation(product)?.batches ?? [];
  return batches
    .filter((batch) => batch.status !== false && (!batch.expiration_date || batch.expiration_date.slice(0, 10) >= today))
    .reduce((largest, batch) => Math.max(largest, batch.batch_stock ?? 0), 0);
}

export function readPrice(record: UnknownRecord): number | undefined {
  const price = readNumber(record, 'price', Number.NaN);
  return Number.isNaN(price) ? undefined : price;
}
