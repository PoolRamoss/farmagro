import { useCallback, useMemo, useState } from 'react';
import { useAsyncResource } from '../../../shared/hooks/useAsyncResource';
import { usePagination } from '../../../shared/hooks/usePagination';
import { supplierService } from '../../suppliers/services/supplierService';
import type { Supplier } from '../../suppliers/types/supplier.types';
import { purchaseService } from '../services/purchaseService';
import type { Purchase } from '../types/purchase.types';
import {
  calculatePurchaseKpis,
  countActivePurchaseFilters,
  DEFAULT_PURCHASE_FILTERS,
  filterPurchases,
  getPurchaseFilterKey,
  type PurchaseFilters,
} from '../utils/purchaseFilters';

const EMPTY_PURCHASES: Purchase[] = [];
const EMPTY_SUPPLIERS: Supplier[] = [];

/** Loads purchases and suppliers and derives filtered rows, KPIs, supplier names and pagination. */
export function usePurchasesList() {
  const [filters, setFilters] = useState<PurchaseFilters>(DEFAULT_PURCHASE_FILTERS);
  const { status } = filters;

  const loadPurchases = useCallback(
    (signal: AbortSignal) => (status === 'ALL' ? purchaseService.getAll(signal) : purchaseService.getByStatus(status, signal)),
    [status],
  );
  const purchases = useAsyncResource(loadPurchases, EMPTY_PURCHASES);

  const loadSuppliers = useCallback((signal: AbortSignal) => supplierService.getAll(signal), []);
  const suppliers = useAsyncResource(loadSuppliers, EMPTY_SUPPLIERS);

  const supplierNames = useMemo(
    () => new Map(suppliers.data.map((supplier) => [supplier.id, supplier.businessName])),
    [suppliers.data],
  );
  const getSupplierName = useCallback((id: string) => supplierNames.get(id) ?? id, [supplierNames]);
  const supplierOptions = useMemo(
    () => suppliers.data.map((supplier) => ({ value: supplier.id, label: `${supplier.id} · ${supplier.businessName}` })),
    [suppliers.data],
  );

  const filteredPurchases = useMemo(
    () => filterPurchases(purchases.data, filters, getSupplierName),
    [purchases.data, filters, getSupplierName],
  );
  const kpis = useMemo(() => calculatePurchaseKpis(purchases.data), [purchases.data]);
  const pagination = usePagination(filteredPurchases, getPurchaseFilterKey(filters));

  const updateFilter = useCallback(<K extends keyof PurchaseFilters>(key: K, value: PurchaseFilters[K]) => {
    setFilters((previous) => ({ ...previous, [key]: value }));
  }, []);

  const clearFilters = useCallback(() => setFilters(DEFAULT_PURCHASE_FILTERS), []);

  return {
    purchases,
    filters,
    updateFilter,
    clearFilters,
    activeFilterCount: countActivePurchaseFilters(filters),
    filteredPurchases,
    kpis,
    pagination,
    getSupplierName,
    supplierOptions,
  };
}
