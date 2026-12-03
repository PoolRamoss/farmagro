import { useCallback } from 'react';
import { useFetch, type FetchState } from '@/hooks/use-fetch';
import { DeliveryService } from '@/services/delivery.service';
import type { Delivery, DeliveryStatus } from '@/types/delivery.types';

const NO_DELIVERIES: Delivery[] = [];

/**
 * Deliveries in any of `statuses`, in the order the statuses are listed.
 * Pass a module-level constant so the array identity (and the request) stays stable.
 */
export function useDeliveriesByStatus(statuses: readonly DeliveryStatus[]): FetchState<Delivery[]> {
  const fetcher = useCallback(
    async (signal: AbortSignal) => {
      const groups = await Promise.all(statuses.map((status) => DeliveryService.listByStatus(status, signal)));
      return groups.flat();
    },
    [statuses],
  );
  return useFetch(fetcher, NO_DELIVERIES);
}

/** Deliveries of one sale; a null id loads nothing (used for the expanded order row). */
export function useSaleDeliveries(saleId: number | null): FetchState<Delivery[]> {
  const fetcher = useCallback(
    (signal: AbortSignal) => (saleId === null ? Promise.resolve(NO_DELIVERIES) : DeliveryService.listBySale(saleId, signal)),
    [saleId],
  );
  return useFetch(fetcher, NO_DELIVERIES);
}
