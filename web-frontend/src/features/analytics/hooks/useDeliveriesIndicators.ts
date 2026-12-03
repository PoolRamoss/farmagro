import { useCallback } from 'react';
import { deliveriesAnalyticsService } from '../services/deliveriesAnalyticsService';
import type { DateRange } from '../types/analytics.types';
import { useAnalyticsQuery } from './useAnalyticsQuery';

/** Indicators of the deliveries tab; the department breakdown follows the date range. */
export function useDeliveriesIndicators(range: DateRange) {
  return {
    summary: useAnalyticsQuery(useCallback((signal: AbortSignal) => deliveriesAnalyticsService.getSummary(signal), [])),
    byStatus: useAnalyticsQuery(useCallback((signal: AbortSignal) => deliveriesAnalyticsService.getByStatus(signal), [])),
    byType: useAnalyticsQuery(useCallback((signal: AbortSignal) => deliveriesAnalyticsService.getByType(signal), [])),
    byDepartment: useAnalyticsQuery(useCallback(
      (signal: AbortSignal) => deliveriesAnalyticsService.getByDepartment(range, signal),
      [range],
    )),
    fulfillment: useAnalyticsQuery(useCallback((signal: AbortSignal) => deliveriesAnalyticsService.getFulfillment(signal), [])),
    late: useAnalyticsQuery(useCallback((signal: AbortSignal) => deliveriesAnalyticsService.getLate(signal), [])),
    deliveredValue: useAnalyticsQuery(useCallback((signal: AbortSignal) => deliveriesAnalyticsService.getDeliveredValue(signal), [])),
  };
}
