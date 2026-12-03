import type { Delivery, DeliveryRequest, DeliveryStatus, DeliveryType } from '@/types/delivery.types';
import type { Purchase, PurchaseDetail, PurchaseRequest } from '@/types/purchase.types';
import {
  PAYMENT_METHODS,
  SALES_CHANNELS,
  TRANSACTION_STATUSES,
  type Sale,
  type SaleDetail,
  type VoucherType,
} from '@/types/sale.types';
import {
  readEnum,
  readNumber,
  readOptionalNumber,
  readOptionalString,
  readRecordArray,
  readString,
  type UnknownRecord,
} from '@/utils/response-guards';

const VOUCHER_TYPES: readonly VoucherType[] = ['RECEIPT', 'INVOICE'];
const DELIVERY_STATUSES: readonly DeliveryStatus[] = ['PENDING', 'ON_THE_WAY', 'DELIVERED', 'CANCELLED'];
const DELIVERY_TYPES: readonly DeliveryType[] = ['Delivery', 'Pickup', 'Courier'];

function toLineDetail(record: UnknownRecord, idKey: string): SaleDetail {
  return {
    id: readOptionalNumber(record, idKey),
    productId: readString(record, 'mongoIdProduct'),
    presentationId: readString(record, 'mongoIdPresentation'),
    batchId: readString(record, 'mongoIdBatch'),
    quantity: readNumber(record, 'quantity'),
    unitPrice: readNumber(record, 'unitPrice'),
    subtotal: readNumber(record, 'subtotal'),
  };
}

export function toSaleDetail(record: UnknownRecord): SaleDetail {
  return toLineDetail(record, 'idSaleDetail');
}

export function toSale(record: UnknownRecord): Sale | null {
  const id = readOptionalNumber(record, 'idSale');
  const status = readEnum(record, 'status', TRANSACTION_STATUSES);
  if (id === undefined || !status) return null;
  return {
    id,
    status,
    saleDate: readOptionalString(record, 'saleDate'),
    invoiceNumber: readString(record, 'invoiceNumber', `#${id}`),
    voucherType: readEnum(record, 'voucherType', VOUCHER_TYPES),
    paymentMethod: readEnum(record, 'paymentMethod', PAYMENT_METHODS),
    salesChannel: readEnum(record, 'salesChannel', SALES_CHANNELS),
    subtotal: readNumber(record, 'subtotal'),
    discount: readNumber(record, 'discount'),
    igv: readNumber(record, 'igv'),
    total: readNumber(record, 'total'),
    notes: readOptionalString(record, 'notes'),
    customerId: readString(record, 'mongoIdCustomer'),
    sellerId: readString(record, 'mongoIdUser'),
    details: readRecordArray(record, 'details').map(toSaleDetail),
  };
}

export function toPurchase(record: UnknownRecord): Purchase | null {
  const id = readOptionalNumber(record, 'idPurchase');
  const status = readEnum(record, 'status', TRANSACTION_STATUSES);
  if (id === undefined || !status) return null;
  return {
    id,
    status,
    purchaseDate: readOptionalString(record, 'purchaseDate'),
    invoiceNumber: readString(record, 'invoiceNumber', `#${id}`),
    expectedDeliveryDate: readOptionalString(record, 'expectedDeliveryDate'),
    subtotal: readNumber(record, 'subtotal'),
    igv: readNumber(record, 'igv'),
    total: readNumber(record, 'total'),
    notes: readOptionalString(record, 'notes'),
    supplierId: readString(record, 'mongoIdSupplier'),
    userId: readString(record, 'mongoIdUser'),
    details: readRecordArray(record, 'details').map((detail): PurchaseDetail => toLineDetail(detail, 'idPurchaseDetails')),
  };
}

export function toDelivery(record: UnknownRecord): Delivery | null {
  const id = readOptionalNumber(record, 'idDelivery');
  const status = readEnum(record, 'status', DELIVERY_STATUSES);
  const deliveryType = readEnum(record, 'deliveryType', DELIVERY_TYPES);
  const saleId = readOptionalNumber(record, 'saleId');
  if (id === undefined || !status || !deliveryType || saleId === undefined) return null;
  return {
    id,
    status,
    deliveryType,
    saleId,
    reference: readString(record, 'reference'),
    deliveryAddress: readOptionalString(record, 'deliveryAddress'),
    ubigeoId: readNumber(record, 'ubigeoId'),
    scheduledDate: readString(record, 'scheduledDate'),
    actualDate: readOptionalString(record, 'actualDate'),
    notes: readOptionalString(record, 'notes'),
  };
}

/** Rebuilds the full PUT payload, since the backend replaces the whole delivery. */
export function toDeliveryRequest(delivery: Delivery, changes: Partial<DeliveryRequest>): DeliveryRequest {
  return {
    deliveryType: delivery.deliveryType,
    reference: delivery.reference,
    deliveryAddress: delivery.deliveryAddress,
    ubigeoId: delivery.ubigeoId,
    scheduledDate: delivery.scheduledDate,
    actualDate: delivery.actualDate,
    status: delivery.status,
    notes: delivery.notes,
    saleId: delivery.saleId,
    ...changes,
  };
}

/** Rebuilds the full PUT payload, since the backend replaces the whole purchase. */
export function toPurchaseRequest(purchase: Purchase, changes: Partial<PurchaseRequest>): PurchaseRequest {
  return {
    purchaseDate: purchase.purchaseDate,
    invoiceNumber: purchase.invoiceNumber,
    expectedDeliveryDate: purchase.expectedDeliveryDate,
    subtotal: purchase.subtotal,
    igv: purchase.igv,
    total: purchase.total,
    status: purchase.status,
    notes: purchase.notes,
    mongoIdSupplier: purchase.supplierId,
    mongoIdUser: purchase.userId,
    details: purchase.details.map((detail) => ({
      mongoIdProduct: detail.productId,
      mongoIdPresentation: detail.presentationId,
      mongoIdBatch: detail.batchId,
      quantity: detail.quantity,
      unitPrice: detail.unitPrice,
      subtotal: detail.subtotal,
    })),
    ...changes,
  };
}
