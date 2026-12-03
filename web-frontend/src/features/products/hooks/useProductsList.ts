import { useCallback, useMemo, useState } from 'react';
import { useAsyncResource } from '../../../shared/hooks/useAsyncResource';
import { usePagination } from '../../../shared/hooks/usePagination';
import { productService } from '../services/productService';
import type { Product } from '../types/product.types';
import {
  countActiveProductFilters,
  DEFAULT_PRODUCT_FILTERS,
  filterProducts,
  getProductFilterKey,
  type ProductFilters,
} from '../utils/productFilters';

const EMPTY_PRODUCTS: Product[] = [];

/** Loads the catalog once and derives filtered rows and pagination. */
export function useProductsList() {
  const [filters, setFilters] = useState<ProductFilters>(DEFAULT_PRODUCT_FILTERS);
  const loadProducts = useCallback((signal: AbortSignal) => productService.getAll(signal), []);
  const products = useAsyncResource(loadProducts, EMPTY_PRODUCTS);
  const filteredProducts = useMemo(() => filterProducts(products.data, filters), [products.data, filters]);
  const pagination = usePagination(filteredProducts, getProductFilterKey(filters));

  const updateFilter = useCallback(<K extends keyof ProductFilters>(key: K, value: ProductFilters[K]) => {
    setFilters((previous) => ({ ...previous, [key]: value }));
  }, []);
  const clearFilters = useCallback(() => setFilters(DEFAULT_PRODUCT_FILTERS), []);

  return {
    products,
    filters,
    updateFilter,
    clearFilters,
    activeFilterCount: countActiveProductFilters(filters),
    filteredProducts,
    pagination,
  };
}
