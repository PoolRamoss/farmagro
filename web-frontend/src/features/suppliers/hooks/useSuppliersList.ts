import { useCallback, useMemo, useState } from 'react';
import { useAsyncResource } from '../../../shared/hooks/useAsyncResource';
import { usePagination } from '../../../shared/hooks/usePagination';
import { supplierService } from '../services/supplierService';
import type { Supplier } from '../types/supplier.types';
import {
  countActiveSupplierFilters,
  DEFAULT_SUPPLIER_FILTERS,
  filterSuppliers,
  getSupplierFilterKey,
  type SupplierFilters,
} from '../utils/supplierFilters';

const EMPTY_SUPPLIERS: Supplier[] = [];

/** Loads suppliers for the selected status and derives filtered rows and pagination. */
export function useSuppliersList() {
  const [filters, setFilters] = useState<SupplierFilters>(DEFAULT_SUPPLIER_FILTERS);
  const { status } = filters;

  const loadSuppliers = useCallback(
    (signal: AbortSignal) => (status === 'all' ? supplierService.getAll(signal) : supplierService.getByStatus(status === 'active', signal)),
    [status],
  );
  const suppliers = useAsyncResource(loadSuppliers, EMPTY_SUPPLIERS);
  const filteredSuppliers = useMemo(() => filterSuppliers(suppliers.data, filters), [suppliers.data, filters]);
  const pagination = usePagination(filteredSuppliers, getSupplierFilterKey(filters));

  const updateFilter = useCallback(<K extends keyof SupplierFilters>(key: K, value: SupplierFilters[K]) => {
    setFilters((previous) => ({ ...previous, [key]: value }));
  }, []);
  const clearFilters = useCallback(() => setFilters(DEFAULT_SUPPLIER_FILTERS), []);

  return {
    suppliers,
    filters,
    updateFilter,
    clearFilters,
    activeFilterCount: countActiveSupplierFilters(filters),
    filteredSuppliers,
    pagination,
  };
}
