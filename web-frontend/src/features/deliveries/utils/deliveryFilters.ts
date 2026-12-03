import { isWithinDateRange } from '../../../shared/utils/date';
import type { Delivery, DeliveryStatus, DeliveryType } from '../types/delivery.types';

export type DeliveryStatusFilter = 'ALL' | DeliveryStatus;

export interface DeliveryFilters {
  search: string;
  status: DeliveryStatusFilter;
  type: DeliveryType | '';
  dateFrom: string;
  dateTo: string;
}

export const DEFAULT_DELIVERY_FILTERS: DeliveryFilters = { search: '', status: 'ALL', type: '', dateFrom: '', dateTo: '' };

export function filterDeliveries(deliveries: readonly Delivery[], filters: DeliveryFilters): Delivery[] {
  const query = filters.search.trim().toLowerCase();
  return deliveries.filter((delivery) => {
    const searchable = [delivery.reference, delivery.deliveryAddress ?? '', String(delivery.saleId ?? '')];
    return (!filters.type || delivery.deliveryType === filters.type)
      && isWithinDateRange(delivery.scheduledDate, filters.dateFrom, filters.dateTo)
      && (!query || searchable.some((value) => value.toLowerCase().includes(query)));
  });
}

export function countDeliveriesByStatus(deliveries: readonly Delivery[]): Record<DeliveryStatus, number> {
  const counts: Record<DeliveryStatus, number> = { PENDING: 0, ON_THE_WAY: 0, DELIVERED: 0, CANCELLED: 0 };
  deliveries.forEach((delivery) => { counts[delivery.status] += 1; });
  return counts;
}

export function countActiveDeliveryFilters(filters: DeliveryFilters): number {
  return (filters.status !== 'ALL' ? 1 : 0) + (filters.type ? 1 : 0) + (filters.dateFrom || filters.dateTo ? 1 : 0);
}

export function getDeliveryFilterKey(filters: DeliveryFilters): string {
  return [filters.search.trim().toLowerCase(), filters.status, filters.type, filters.dateFrom, filters.dateTo].join('|');
}
