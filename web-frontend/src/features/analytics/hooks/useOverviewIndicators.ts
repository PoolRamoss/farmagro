import { useCallback } from 'react';
import { deliveriesAnalyticsService } from '../services/deliveriesAnalyticsService';
import { personsAnalyticsService } from '../services/personsAnalyticsService';
import { productsAnalyticsService } from '../services/productsAnalyticsService';
import { salesAnalyticsService } from '../services/salesAnalyticsService';
import { suppliersAnalyticsService } from '../services/suppliersAnalyticsService';
import type { DateRange } from '../types/analytics.types';
import { getPreviousRange } from '../utils/periods';
import { useAnalyticsQuery } from './useAnalyticsQuery';

/** Same defaults as the products tab, so both screens report the same critical counts. */
export const OVERVIEW_STOCK_THRESHOLD = 70;
export const OVERVIEW_EXPIRY_DAYS = 30;

/**
 * Indicators of the general dashboard: the most relevant figure of every section (sales, purchases,
 * inventory, persons, suppliers, deliveries). Sales and purchases compare the range with the previous one.
 */
export function useOverviewIndicators(range: DateRange) {
  const salesComparison = useAnalyticsQuery(useCallback(async (signal: AbortSignal) => {
    const [current, previous] = await Promise.all([
      salesAnalyticsService.getSalesSummary(range, signal),
      salesAnalyticsService.getSalesSummary(getPreviousRange(range), signal),
    ]);
    return { current, previous };
  }, [range]));
  const purchasesComparison = useAnalyticsQuery(useCallback(async (signal: AbortSignal) => {
    const [current, previous] = await Promise.all([
      salesAnalyticsService.getPurchasesSummary(range, signal),
      salesAnalyticsService.getPurchasesSummary(getPreviousRange(range), signal),
    ]);
    return { current, previous };
  }, [range]));

  return {
    salesComparison,
    purchasesComparison,
    stockValue: useAnalyticsQuery(useCallback((signal: AbortSignal) => productsAnalyticsService.getStockValue(signal), [])),
    criticalStock: useAnalyticsQuery(useCallback(
      (signal: AbortSignal) => productsAnalyticsService.getCriticalStock(OVERVIEW_STOCK_THRESHOLD, signal), [],
    )),
    expiringLots: useAnalyticsQuery(useCallback(
      (signal: AbortSignal) => productsAnalyticsService.getExpiringLots(OVERVIEW_EXPIRY_DAYS, signal), [],
    )),
    channels: useAnalyticsQuery(useCallback((signal: AbortSignal) => salesAnalyticsService.getSalesByChannel(signal), [])),
    paymentMethods: useAnalyticsQuery(useCallback((signal: AbortSignal) => salesAnalyticsService.getSalesByPaymentMethod(signal), [])),
    salesByStatus: useAnalyticsQuery(useCallback((signal: AbortSignal) => salesAnalyticsService.getSalesByStatus(signal), [])),
    supplierRetention: useAnalyticsQuery(useCallback((signal: AbortSignal) => suppliersAnalyticsService.getRetention(signal), [])),
    clientRetention: useAnalyticsQuery(useCallback((signal: AbortSignal) => personsAnalyticsService.getClientRetention(signal), [])),
    deliveries: useAnalyticsQuery(useCallback((signal: AbortSignal) => deliveriesAnalyticsService.getSummary(signal), [])),
  };
}
