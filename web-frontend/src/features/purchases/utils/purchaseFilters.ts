import { TRANSACTION_STATUS, type TransactionStatus } from '../../../shared/constants/transactionStatus';
import { isWithinDateRange } from '../../../shared/utils/date';
import { sumBy } from '../../../shared/utils/money';
import type { Purchase } from '../types/purchase.types';

export type PurchaseStatusFilter = 'ALL' | TransactionStatus;

export interface PurchaseFilters {
  search: string;
  status: PurchaseStatusFilter;
  supplierId: string;
  dateFrom: string;
  dateTo: string;
}

export const DEFAULT_PURCHASE_FILTERS: PurchaseFilters = { search: '', status: 'ALL', supplierId: '', dateFrom: '', dateTo: '' };

export interface PurchaseKpis {
  paidAmount: number;
  pendingAmount: number;
  cancelledCount: number;
  totalCount: number;
}

/** Applies local filters; the supplier name lookup lets users search by business name. */
export function filterPurchases(
  purchases: readonly Purchase[],
  filters: PurchaseFilters,
  getSupplierName: (supplierId: string) => string,
): Purchase[] {
  const query = filters.search.trim().toLowerCase();
  return purchases.filter((purchase) => {
    const searchable = [purchase.invoiceNumber, purchase.mongoIdSupplier, getSupplierName(purchase.mongoIdSupplier), purchase.notes ?? ''];
    return (!filters.supplierId || purchase.mongoIdSupplier === filters.supplierId)
      && isWithinDateRange(purchase.purchaseDate, filters.dateFrom, filters.dateTo)
      && (!query || searchable.some((value) => value.toLowerCase().includes(query)));
  });
}

export function calculatePurchaseKpis(purchases: readonly Purchase[]): PurchaseKpis {
  return {
    paidAmount: sumBy(purchases.filter((purchase) => purchase.status === TRANSACTION_STATUS.paid), (purchase) => purchase.total),
    pendingAmount: sumBy(purchases.filter((purchase) => purchase.status === TRANSACTION_STATUS.pending), (purchase) => purchase.total),
    cancelledCount: purchases.filter((purchase) => purchase.status === TRANSACTION_STATUS.cancelled).length,
    totalCount: purchases.length,
  };
}

export function countActivePurchaseFilters(filters: PurchaseFilters): number {
  return (filters.status !== 'ALL' ? 1 : 0) + (filters.supplierId ? 1 : 0) + (filters.dateFrom || filters.dateTo ? 1 : 0);
}

export function getPurchaseFilterKey(filters: PurchaseFilters): string {
  return [filters.search.trim().toLowerCase(), filters.status, filters.supplierId, filters.dateFrom, filters.dateTo].join('|');
}
