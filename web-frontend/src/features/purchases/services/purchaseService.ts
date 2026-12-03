import type { ApiResource } from '../../../shared/api/apiResources';
import { httpClient } from '../../../shared/api/httpClient';
import { fetchAllPages } from '../../../shared/api/pagination';
import { pathSegment } from '../../../shared/api/path';
import {
  expectArray,
  expectNumber,
  expectOneOf,
  isRecord,
  readNumber,
  readOptionalString,
  readRecordArray,
  readString,
  type UnknownRecord,
} from '../../../shared/api/responseGuards';
import { isTransactionStatus, type TransactionStatus } from '../../../shared/constants/transactionStatus';
import { roundMoney } from '../../../shared/utils/money';
import type { Purchase, PurchaseDetail, PurchaseRequest } from '../types/purchase.types';

const RESOURCE: ApiResource = 'purchases';

function toPurchaseDetail(record: UnknownRecord): PurchaseDetail {
  const quantity = expectNumber(record, 'quantity', RESOURCE);
  const unitPrice = expectNumber(record, 'unitPrice', RESOURCE);
  return {
    idPurchaseDetails: readNumber(record, 'idPurchaseDetails', Number.NaN) || undefined,
    quantity,
    unitPrice,
    subtotal: readNumber(record, 'subtotal', roundMoney(quantity * unitPrice)),
    mongoIdProduct: readString(record, 'mongoIdProduct'),
    mongoIdPresentation: readString(record, 'mongoIdPresentation'),
    mongoIdBatch: readString(record, 'mongoIdBatch'),
  };
}

/**
 * Validates a purchase. Rows that are not a purchase (no object, no id) are
 * skipped; a purchase whose amounts, detail figures or status break the
 * contract rejects the response as `invalid-response`.
 */
export function toPurchase(value: unknown): Purchase | null {
  if (!isRecord(value)) return null;
  const idPurchase = readNumber(value, 'idPurchase', Number.NaN);
  if (!Number.isFinite(idPurchase)) return null;
  return {
    idPurchase,
    purchaseDate: readOptionalString(value, 'purchaseDate'),
    invoiceNumber: readString(value, 'invoiceNumber', '—'),
    expectedDeliveryDate: readOptionalString(value, 'expectedDeliveryDate'),
    subtotal: expectNumber(value, 'subtotal', RESOURCE),
    igv: expectNumber(value, 'igv', RESOURCE),
    total: expectNumber(value, 'total', RESOURCE),
    status: expectOneOf(value, 'status', isTransactionStatus, RESOURCE),
    notes: readOptionalString(value, 'notes'),
    mongoIdSupplier: readString(value, 'mongoIdSupplier'),
    mongoIdUser: readString(value, 'mongoIdUser'),
    details: readRecordArray(value, 'details').map(toPurchaseDetail),
  };
}

function toPurchaseList(data: unknown): Purchase[] {
  return expectArray(data, RESOURCE).map(toPurchase).filter((purchase): purchase is Purchase => purchase !== null);
}

/**
 * Functional API client for purchases (`/purchases`). Every method, path, query parameter and body field used here is
 * declared in docs/api/functional-api.openapi.json; src/test/functionalApiContract.test.ts checks each call.
 */
export const purchaseService = {
  /** Loads every purchase walking the paginated endpoint, so inventory movements are complete. */
  getAll: (signal?: AbortSignal) =>
    fetchAllPages((page, size) =>
      httpClient.get<unknown>('/purchases', { params: { page, size }, signal }).then((r) => toPurchaseList(r.data)),
    ),

  getByStatus: (status: TransactionStatus, signal?: AbortSignal) =>
    fetchAllPages((page, size) =>
      httpClient.get<unknown>(`/purchases/status/${pathSegment(status, 'estado')}`, { params: { page, size }, signal })
        .then((r) => toPurchaseList(r.data)),
    ),

  create: (request: PurchaseRequest) => httpClient.post<unknown>('/purchases', request).then(() => undefined),

  /** Edits the header of a purchase; `request` must carry the stored details unchanged. */
  update: (id: number, request: PurchaseRequest) =>
    httpClient.put<unknown>(`/purchases/${pathSegment(id)}`, request).then(() => undefined),

  cancel: (id: number) => httpClient.patch(`/purchases/${pathSegment(id)}/delete`).then(() => undefined),

  restore: (id: number) => httpClient.patch(`/purchases/${pathSegment(id)}/restore`).then(() => undefined),
};
