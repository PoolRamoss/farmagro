import { TRANSACTION_STATUS, type TransactionStatus } from '../../../shared/constants/transactionStatus';
import { isWithinDateRange } from '../../../shared/utils/date';
import { sumBy } from '../../../shared/utils/money';
import type { Sale, SalesChannel } from '../types/sale.types';

export type SaleStatusFilter = 'ALL' | TransactionStatus;

export interface SaleFilters {
  search: string;
  status: SaleStatusFilter;
  channel: SalesChannel | '';
  dateFrom: string;
  dateTo: string;
}

export const DEFAULT_SALE_FILTERS: SaleFilters = { search: '', status: 'ALL', channel: '', dateFrom: '', dateTo: '' };

export interface SaleKpis {
  paidAmount: number;
  pendingAmount: number;
  cancelledCount: number;
  totalCount: number;
}

function matchesSearch(sale: Sale, query: string): boolean {
  if (!query) return true;
  return [sale.invoiceNumber, sale.mongoIdCustomer, sale.notes ?? ''].some((value) => value.toLowerCase().includes(query));
}

/** Applies the local filters (status is resolved remotely by the loader). */
export function filterSales(sales: readonly Sale[], filters: SaleFilters): Sale[] {
  const query = filters.search.trim().toLowerCase();
  return sales.filter((sale) =>
    (!filters.channel || sale.salesChannel === filters.channel)
    && isWithinDateRange(sale.saleDate, filters.dateFrom, filters.dateTo)
    && matchesSearch(sale, query));
}

export function calculateSaleKpis(sales: readonly Sale[]): SaleKpis {
  return {
    paidAmount: sumBy(sales.filter((sale) => sale.status === TRANSACTION_STATUS.paid), (sale) => sale.total),
    pendingAmount: sumBy(sales.filter((sale) => sale.status === TRANSACTION_STATUS.pending), (sale) => sale.total),
    cancelledCount: sales.filter((sale) => sale.status === TRANSACTION_STATUS.cancelled).length,
    totalCount: sales.length,
  };
}

export function countActiveSaleFilters(filters: SaleFilters): number {
  return (filters.status !== 'ALL' ? 1 : 0) + (filters.channel ? 1 : 0) + (filters.dateFrom || filters.dateTo ? 1 : 0);
}

/** Key that changes whenever a filter changes, used to reset pagination. */
export function getSaleFilterKey(filters: SaleFilters): string {
  return [filters.search.trim().toLowerCase(), filters.status, filters.channel, filters.dateFrom, filters.dateTo].join('|');
}
