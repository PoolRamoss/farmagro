import { useCallback, useEffect, useRef } from 'react';
import { useFetch, type FetchState } from '@/hooks/use-fetch';
import { SaleService } from '@/services/sale.service';
import { useSalesFeedStore } from '@/store/sales-feed.store';
import type { Sale, TransactionStatus } from '@/types/sale.types';

const NO_SALES: Sale[] = [];

export type SaleFilter = TransactionStatus | 'all';

export function useSales(status: SaleFilter): FetchState<Sale[]> {
  const fetcher = useCallback(
    (signal: AbortSignal) => (status === 'all' ? SaleService.list(signal) : SaleService.listByStatus(status, signal)),
    [status],
  );
  return useFetch(fetcher, NO_SALES);
}

export function useSellerSales(sellerId: string): FetchState<Sale[]> {
  const revision = useSalesFeedStore((state) => state.revision);
  const fetcher = useCallback((signal: AbortSignal) => SaleService.listBySeller(sellerId, signal), [sellerId]);
  const state = useFetch(fetcher, NO_SALES);
  const lastRevision = useRef(revision);
  const { refresh } = state;

  useEffect(() => {
    if (lastRevision.current === revision) return;
    lastRevision.current = revision;
    refresh();
  }, [refresh, revision]);

  return state;
}

export function useCustomerSales(customerId: string): FetchState<Sale[]> {
  const fetcher = useCallback((signal: AbortSignal) => SaleService.listByCustomer(customerId, signal), [customerId]);
  return useFetch(fetcher, NO_SALES);
}
