import { analyticsClient } from '../../../shared/api/httpClient';
import { readNumber } from '../../../shared/api/responseGuards';
import type { DateRange, Distribution, ProductSales, SupplierPurchases, TransactionSummary } from '../types/analytics.types';
import { readRequiredList, readStringValue, toDistribution, toRecord, toTransactionSummary } from '../utils/analyticsParsers';

function rangeParams(range: DateRange) {
  return { date_from: range.from || undefined, date_to: range.to || undefined };
}

/** `/analytics/sales/*` and `/analytics/purchases/*` — transactional indicators from SQL Server. */
export const salesAnalyticsService = {
  getSalesSummary: (range: DateRange, signal?: AbortSignal): Promise<TransactionSummary> =>
    analyticsClient.get<unknown>('/sales/summary', { params: rangeParams(range), signal })
      .then((r) => toTransactionSummary(r.data, 'total_sales')),

  getSalesByStatus: (signal?: AbortSignal): Promise<Distribution> =>
    analyticsClient.get<unknown>('/sales/by-status', { signal }).then((r) => toDistribution(r.data, 'status')),

  getSalesByChannel: (signal?: AbortSignal): Promise<Distribution> =>
    analyticsClient.get<unknown>('/sales/by-channel', { signal }).then((r) => toDistribution(r.data, 'channel')),

  getSalesByPaymentMethod: (signal?: AbortSignal): Promise<Distribution> =>
    analyticsClient.get<unknown>('/sales/by-payment-method', { signal }).then((r) => toDistribution(r.data, 'payment_method')),

  getTopSoldProducts: (top: number, signal?: AbortSignal): Promise<ProductSales[]> =>
    analyticsClient.get<unknown>('/sales/top-products', { params: { top }, signal }).then((r) =>
      readRequiredList(toRecord(r.data), 'products').map((row) => ({
        productId: readStringValue(row, 'product_id'),
        totalUnits: readNumber(row, 'total_units'),
        totalAmount: readNumber(row, 'total_revenue'),
      }))),

  getPurchasesSummary: (range: DateRange, signal?: AbortSignal): Promise<TransactionSummary> =>
    analyticsClient.get<unknown>('/purchases/summary', { params: rangeParams(range), signal })
      .then((r) => toTransactionSummary(r.data, 'total_orders')),

  getPurchasesByStatus: (signal?: AbortSignal): Promise<Distribution> =>
    analyticsClient.get<unknown>('/purchases/by-status', { signal }).then((r) => toDistribution(r.data, 'status')),

  getTopSuppliers: (top: number, signal?: AbortSignal): Promise<SupplierPurchases[]> =>
    analyticsClient.get<unknown>('/purchases/top-suppliers', { params: { top }, signal }).then((r) =>
      readRequiredList(toRecord(r.data), 'suppliers').map((row) => ({
        supplierId: readStringValue(row, 'supplier_id'),
        totalOrders: readNumber(row, 'total_orders'),
        totalAmount: readNumber(row, 'total_amount'),
      }))),

  getTopPurchasedProducts: (top: number, signal?: AbortSignal): Promise<ProductSales[]> =>
    analyticsClient.get<unknown>('/purchases/top-products', { params: { top }, signal }).then((r) =>
      readRequiredList(toRecord(r.data), 'products').map((row) => ({
        productId: readStringValue(row, 'product_id'),
        totalUnits: readNumber(row, 'total_units'),
        totalAmount: readNumber(row, 'total_spent'),
      }))),
};
