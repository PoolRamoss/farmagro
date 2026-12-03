import { useCallback } from 'react';
import { useFetch, type FetchState } from '@/hooks/use-fetch';
import { ProductService } from '@/services/product.service';
import type { Product, ProductStatusFilter } from '@/types/product.types';

const NO_PRODUCTS: Product[] = [];

export function useProducts(status: ProductStatusFilter): FetchState<Product[]> {
  const fetcher = useCallback((signal: AbortSignal) => ProductService.list(status, signal), [status]);
  return useFetch(fetcher, NO_PRODUCTS);
}
