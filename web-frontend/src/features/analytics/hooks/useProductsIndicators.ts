import { useCallback, useState } from 'react';
import { productsAnalyticsService } from '../services/productsAnalyticsService';
import { useAnalyticsQuery } from './useAnalyticsQuery';

export const STOCK_THRESHOLD_OPTIONS = [30, 70, 100, 200] as const;
export const EXPIRY_DAY_OPTIONS = [30, 90, 180, 365] as const;

/** Indicators of the products & inventory tab, with stock threshold and expiry horizon. */
export function useProductsIndicators() {
  const [threshold, setThreshold] = useState<number>(70);
  const [expiryDays, setExpiryDays] = useState<number>(180);

  return {
    threshold,
    setThreshold,
    expiryDays,
    setExpiryDays,
    toxicity: useAnalyticsQuery(useCallback((signal: AbortSignal) => productsAnalyticsService.getToxicity(signal), [])),
    license: useAnalyticsQuery(useCallback((signal: AbortSignal) => productsAnalyticsService.getLicenseKpi(signal), [])),
    categories: useAnalyticsQuery(useCallback((signal: AbortSignal) => productsAnalyticsService.getByCategory(signal), [])),
    stockValue: useAnalyticsQuery(useCallback((signal: AbortSignal) => productsAnalyticsService.getStockValue(signal), [])),
    criticalStock: useAnalyticsQuery(useCallback(
      (signal: AbortSignal) => productsAnalyticsService.getCriticalStock(threshold, signal),
      [threshold],
    )),
    expiringLots: useAnalyticsQuery(useCallback(
      (signal: AbortSignal) => productsAnalyticsService.getExpiringLots(expiryDays, signal),
      [expiryDays],
    )),
  };
}
