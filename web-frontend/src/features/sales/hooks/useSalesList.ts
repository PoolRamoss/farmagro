import { useCallback, useMemo, useState } from 'react';
import { useAsyncResource } from '../../../shared/hooks/useAsyncResource';
import { usePagination } from '../../../shared/hooks/usePagination';
import { saleService } from '../services/saleService';
import type { Sale } from '../types/sale.types';
import {
  calculateSaleKpis,
  countActiveSaleFilters,
  DEFAULT_SALE_FILTERS,
  filterSales,
  getSaleFilterKey,
  type SaleFilters,
} from '../utils/saleFilters';

const EMPTY_SALES: Sale[] = [];

/** Loads sales for the selected status and derives filtered rows, KPIs and pagination. */
export function useSalesList() {
  const [filters, setFilters] = useState<SaleFilters>(DEFAULT_SALE_FILTERS);
  const { status } = filters;

  const loadSales = useCallback(
    (signal: AbortSignal) => (status === 'ALL' ? saleService.getAll(signal) : saleService.getByStatus(status, signal)),
    [status],
  );
  const sales = useAsyncResource(loadSales, EMPTY_SALES);

  const filteredSales = useMemo(() => filterSales(sales.data, filters), [sales.data, filters]);
  const kpis = useMemo(() => calculateSaleKpis(sales.data), [sales.data]);
  const pagination = usePagination(filteredSales, getSaleFilterKey(filters));

  const updateFilter = useCallback(<K extends keyof SaleFilters>(key: K, value: SaleFilters[K]) => {
    setFilters((previous) => ({ ...previous, [key]: value }));
  }, []);

  const clearFilters = useCallback(() => setFilters(DEFAULT_SALE_FILTERS), []);

  return {
    sales,
    filters,
    updateFilter,
    clearFilters,
    activeFilterCount: countActiveSaleFilters(filters),
    filteredSales,
    kpis,
    pagination,
  };
}
