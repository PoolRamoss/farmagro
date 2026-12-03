import { useCallback } from 'react';
import { useFetch, type FetchState } from '@/hooks/use-fetch';
import { SupplierService } from '@/services/supplier.service';
import type { Supplier } from '@/types/supplier.types';

export function useSupplier(supplierId: string): FetchState<Supplier | null> {
  const fetcher = useCallback(
    (signal: AbortSignal) => (supplierId ? SupplierService.getById(supplierId, signal) : Promise.resolve(null)),
    [supplierId],
  );
  return useFetch<Supplier | null>(fetcher, null);
}
