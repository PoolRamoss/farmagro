import { matchesCategory } from '../../../shared/constants/productCategories';
import type { RecordStatusFilter } from '../../../shared/constants/transactionStatus';
import type { Product } from '../types/product.types';

export interface ProductFilters {
  search: string;
  category: string;
  status: RecordStatusFilter;
}

export const DEFAULT_PRODUCT_FILTERS: ProductFilters = { search: '', category: '', status: 'active' };

function matchesStatus(product: Product, status: RecordStatusFilter): boolean {
  if (status === 'all') return true;
  return status === 'active' ? product.status : !product.status;
}

export function filterProducts(products: readonly Product[], filters: ProductFilters): Product[] {
  const query = filters.search.trim().toLowerCase();
  return products.filter((product) =>
    matchesStatus(product, filters.status)
    && matchesCategory(product.categories, filters.category)
    && (!query || [product.name, product.brand, product.skuCode ?? ''].some((value) => value.toLowerCase().includes(query))));
}

export function countActiveProductFilters(filters: ProductFilters): number {
  return (filters.category ? 1 : 0) + (filters.status !== DEFAULT_PRODUCT_FILTERS.status ? 1 : 0);
}

export function getProductFilterKey(filters: ProductFilters): string {
  return [filters.search.trim().toLowerCase(), filters.category, filters.status].join('|');
}
