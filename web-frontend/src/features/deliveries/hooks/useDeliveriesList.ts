import { useCallback, useMemo, useState } from 'react';
import { useAsyncResource } from '../../../shared/hooks/useAsyncResource';
import { usePagination } from '../../../shared/hooks/usePagination';
import { deliveryService } from '../services/deliveryService';
import type { Delivery } from '../types/delivery.types';
import {
  countActiveDeliveryFilters,
  countDeliveriesByStatus,
  DEFAULT_DELIVERY_FILTERS,
  filterDeliveries,
  getDeliveryFilterKey,
  type DeliveryFilters,
} from '../utils/deliveryFilters';

const EMPTY_DELIVERIES: Delivery[] = [];

/** Loads deliveries for the selected status and derives filtered rows, counters and pagination. */
export function useDeliveriesList() {
  const [filters, setFilters] = useState<DeliveryFilters>(DEFAULT_DELIVERY_FILTERS);
  const { status } = filters;

  const loadDeliveries = useCallback(
    (signal: AbortSignal) => (status === 'ALL' ? deliveryService.getAll(signal) : deliveryService.getByStatus(status, signal)),
    [status],
  );
  const deliveries = useAsyncResource(loadDeliveries, EMPTY_DELIVERIES);

  const filteredDeliveries = useMemo(() => filterDeliveries(deliveries.data, filters), [deliveries.data, filters]);
  const countByStatus = useMemo(() => countDeliveriesByStatus(deliveries.data), [deliveries.data]);
  const pagination = usePagination(filteredDeliveries, getDeliveryFilterKey(filters));

  const updateFilter = useCallback(<K extends keyof DeliveryFilters>(key: K, value: DeliveryFilters[K]) => {
    setFilters((previous) => ({ ...previous, [key]: value }));
  }, []);

  const clearFilters = useCallback(() => setFilters(DEFAULT_DELIVERY_FILTERS), []);

  return {
    deliveries,
    filters,
    updateFilter,
    clearFilters,
    activeFilterCount: countActiveDeliveryFilters(filters),
    filteredDeliveries,
    countByStatus,
    pagination,
  };
}
