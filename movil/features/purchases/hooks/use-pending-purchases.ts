import { useCallback } from 'react';
import { useFetch, type FetchState } from '@/hooks/use-fetch';
import { PurchaseService } from '@/services/purchase.service';
import type { Purchase } from '@/types/purchase.types';

const NO_PURCHASES: Purchase[] = [];

export function usePendingPurchases(): FetchState<Purchase[]> {
  const fetcher = useCallback((signal: AbortSignal) => PurchaseService.listByStatus('PENDING', signal), []);
  return useFetch(fetcher, NO_PURCHASES);
}
