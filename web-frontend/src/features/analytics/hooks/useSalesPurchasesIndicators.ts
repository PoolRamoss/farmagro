import { useCallback } from 'react';
import { salesAnalyticsService } from '../services/salesAnalyticsService';
import type { DateRange, TransactionSummary } from '../types/analytics.types';
import { getPreviousRange } from '../utils/periods';
import { useAnalyticsQuery } from './useAnalyticsQuery';

const TOP_ITEMS = 10;

async function compare(
  load: (range: DateRange, signal: AbortSignal) => Promise<TransactionSummary>,
  range: DateRange,
  signal: AbortSignal,
) {
  const [current, previous] = await Promise.all([load(range, signal), load(getPreviousRange(range), signal)]);
  return { current, previous };
}

/** Indicators of the sales & purchases tab; summaries follow the selected date range. */
export function useSalesPurchasesIndicators(range: DateRange) {
  return {
    sales: useAnalyticsQuery(useCallback(
      (signal: AbortSignal) => compare(salesAnalyticsService.getSalesSummary, range, signal),
      [range],
    )),
    purchases: useAnalyticsQuery(useCallback(
      (signal: AbortSignal) => compare(salesAnalyticsService.getPurchasesSummary, range, signal),
      [range],
    )),
    salesByStatus: useAnalyticsQuery(useCallback((signal: AbortSignal) => salesAnalyticsService.getSalesByStatus(signal), [])),
    purchasesByStatus: useAnalyticsQuery(useCallback((signal: AbortSignal) => salesAnalyticsService.getPurchasesByStatus(signal), [])),
    topSoldProducts: useAnalyticsQuery(useCallback((signal: AbortSignal) => salesAnalyticsService.getTopSoldProducts(TOP_ITEMS, signal), [])),
    topSuppliers: useAnalyticsQuery(useCallback((signal: AbortSignal) => salesAnalyticsService.getTopSuppliers(TOP_ITEMS, signal), [])),
    topPurchasedProducts: useAnalyticsQuery(useCallback(
      (signal: AbortSignal) => salesAnalyticsService.getTopPurchasedProducts(TOP_ITEMS, signal),
      [],
    )),
  };
}
