import type { ApiResource } from '../../../shared/api/apiResources';
import { httpClient } from '../../../shared/api/httpClient';
import { fetchAllPages } from '../../../shared/api/pagination';
import { pathSegment } from '../../../shared/api/path';
import {
  expectArray,
  expectNumber,
  expectOneOf,
  expectRecord,
  isRecord,
  readNumber,
  readOneOf,
  readOptionalString,
  readRecordArray,
  readString,
  type UnknownRecord,
} from '../../../shared/api/responseGuards';
import { isTransactionStatus, type TransactionStatus } from '../../../shared/constants/transactionStatus';
import { roundMoney } from '../../../shared/utils/money';
import { isPaymentMethod, isSalesChannel, isVoucherType } from '../constants/saleOptions';
import type { Sale, SaleDetail, SaleRequest } from '../types/sale.types';

const RESOURCE: ApiResource = 'sales';

function toSaleDetail(record: UnknownRecord): SaleDetail {
  const quantity = expectNumber(record, 'quantity', RESOURCE);
  const unitPrice = expectNumber(record, 'unitPrice', RESOURCE);
  const itemDiscount = expectNumber(record, 'itemDiscount', RESOURCE);
  return {
    idSaleDetail: readNumber(record, 'idSaleDetail', Number.NaN) || undefined,
    quantity,
    unitPrice,
    itemDiscount,
    subtotal: readNumber(record, 'subtotal', roundMoney(quantity * unitPrice - itemDiscount)),
    mongoIdProduct: readString(record, 'mongoIdProduct'),
    mongoIdPresentation: readString(record, 'mongoIdPresentation'),
    mongoIdBatch: readString(record, 'mongoIdBatch'),
  };
}

/**
 * Validates a sale. Rows that are not a sale (no object, no id) are skipped;
 * a sale whose amounts, detail figures or status break the contract rejects
 * the response as `invalid-response` instead of showing zero or "pending".
 */
export function toSale(value: unknown): Sale | null {
  if (!isRecord(value)) return null;
  const idSale = readNumber(value, 'idSale', Number.NaN);
  if (!Number.isFinite(idSale)) return null;
  return {
    idSale,
    saleDate: readOptionalString(value, 'saleDate'),
    invoiceNumber: readString(value, 'invoiceNumber', '—'),
    voucherType: readOneOf(value, 'voucherType', isVoucherType),
    paymentMethod: readOneOf(value, 'paymentMethod', isPaymentMethod),
    subtotal: expectNumber(value, 'subtotal', RESOURCE),
    discount: expectNumber(value, 'discount', RESOURCE),
    igv: expectNumber(value, 'igv', RESOURCE),
    total: expectNumber(value, 'total', RESOURCE),
    status: expectOneOf(value, 'status', isTransactionStatus, RESOURCE),
    notes: readOptionalString(value, 'notes'),
    salesChannel: readOneOf(value, 'salesChannel', isSalesChannel),
    mongoIdCustomer: readString(value, 'mongoIdCustomer'),
    mongoIdUser: readString(value, 'mongoIdUser'),
    details: readRecordArray(value, 'details').map(toSaleDetail),
  };
}

function toRequiredSale(data: unknown): Sale {
  const sale = toSale(expectRecord(data, RESOURCE));
  if (!sale) throw new Error('La venta devuelta por el servidor está incompleta.');
  return sale;
}

function toSaleList(data: unknown): Sale[] {
  return expectArray(data, RESOURCE).map(toSale).filter((sale): sale is Sale => sale !== null);
}

/**
 * Functional API client for sales (`/sales`). Every method, path, query parameter and body field used here is
 * declared in docs/api/functional-api.openapi.json; src/test/functionalApiContract.test.ts checks each call.
 */
export const saleService = {
  getAll: (signal?: AbortSignal) =>
    fetchAllPages((page, size) =>
      httpClient.get<unknown>('/sales', { params: { page, size }, signal }).then((r) => toSaleList(r.data)),
    ),

  getByStatus: (status: TransactionStatus, signal?: AbortSignal) =>
    fetchAllPages((page, size) =>
      httpClient
        .get<unknown>(`/sales/status/${pathSegment(status, 'estado')}`, { params: { page, size }, signal })
        .then((r) => toSaleList(r.data)),
    ),

  getByCustomer: (customerId: string, signal?: AbortSignal) =>
    fetchAllPages((page, size) =>
      httpClient
        .get<unknown>(`/sales/customer/${pathSegment(customerId, 'cliente')}`, { params: { page, size }, signal })
        .then((r) => toSaleList(r.data)),
    ),

  /** Registers a sale; the backend assigns the voucher number when the request has none. */
  create: (request: SaleRequest) => httpClient.post<unknown>('/sales', request).then((r) => toRequiredSale(r.data)),

  /** Edits a pending sale; `request` must carry the stored details unchanged. */
  update: (id: number, request: SaleRequest) =>
    httpClient.put<unknown>(`/sales/${pathSegment(id)}`, request).then(() => undefined),

  cancel: (id: number) => httpClient.patch(`/sales/${pathSegment(id)}/cancel`).then(() => undefined),

  restore: (id: number) => httpClient.patch(`/sales/${pathSegment(id)}/restore`).then(() => undefined),

  pay: (id: number) => httpClient.patch(`/sales/${pathSegment(id)}/pay`).then(() => undefined),
};
