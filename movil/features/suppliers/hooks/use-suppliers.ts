import { useCallback } from 'react';
import { useFetch, type FetchState } from '@/hooks/use-fetch';
import { SupplierService } from '@/services/supplier.service';
import type { StatusFilter } from '@/types/person.types';
import type { Supplier } from '@/types/supplier.types';

const NO_SUPPLIERS: Supplier[] = [];

export function useSuppliers(status: StatusFilter): FetchState<Supplier[]> {
  const fetcher = useCallback((signal: AbortSignal) => SupplierService.list(status, signal), [status]);
  return useFetch(fetcher, NO_SUPPLIERS);
}
