import { useCallback } from 'react';
import { useFetch, type FetchState } from '@/hooks/use-fetch';
import { ProductService } from '@/services/product.service';
import type { Product } from '@/types/product.types';

export function useProduct(productId: string): FetchState<Product | null> {
  const fetcher = useCallback(
    (signal: AbortSignal) => (productId ? ProductService.getById(productId, signal) : Promise.resolve(null)),
    [productId],
  );
  return useFetch<Product | null>(fetcher, null);
}
