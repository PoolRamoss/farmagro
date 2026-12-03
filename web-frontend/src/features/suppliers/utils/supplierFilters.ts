import { matchesCategory } from '../../../shared/constants/productCategories';
import type { RecordStatusFilter } from '../../../shared/constants/transactionStatus';
import type { Supplier } from '../types/supplier.types';

export interface SupplierFilters {
  search: string;
  category: string;
  status: RecordStatusFilter;
}

export const DEFAULT_SUPPLIER_FILTERS: SupplierFilters = { search: '', category: '', status: 'active' };

/** Applies category and text filters locally (status is resolved by the loader). */
export function filterSuppliers(suppliers: readonly Supplier[], filters: SupplierFilters): Supplier[] {
  const query = filters.search.trim().toLowerCase();
  return suppliers.filter((supplier) =>
    matchesCategory(supplier.productCategories, filters.category)
    && (!query || [supplier.businessName, supplier.documentNumber, supplier.email, supplier.contactName ?? '']
      .some((value) => value.toLowerCase().includes(query))));
}

export function countActiveSupplierFilters(filters: SupplierFilters): number {
  return (filters.category ? 1 : 0) + (filters.status !== DEFAULT_SUPPLIER_FILTERS.status ? 1 : 0);
}

export function getSupplierFilterKey(filters: SupplierFilters): string {
  return [filters.search.trim().toLowerCase(), filters.category, filters.status].join('|');
}
