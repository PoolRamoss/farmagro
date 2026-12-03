import { useCallback } from 'react';
import { suppliersAnalyticsService } from '../services/suppliersAnalyticsService';
import { useAnalyticsQuery } from './useAnalyticsQuery';

const TOP_VARIETY = 10;
const RECENT_DAYS = 90;

/** Indicators of the suppliers tab. */
export function useSuppliersIndicators() {
  return {
    recentDays: RECENT_DAYS,
    documentTypes: useAnalyticsQuery(useCallback((signal: AbortSignal) => suppliersAnalyticsService.getDocumentTypes(signal), [])),
    retention: useAnalyticsQuery(useCallback((signal: AbortSignal) => suppliersAnalyticsService.getRetention(signal), [])),
    categories: useAnalyticsQuery(useCallback((signal: AbortSignal) => suppliersAnalyticsService.getByCategory(signal), [])),
    locations: useAnalyticsQuery(useCallback((signal: AbortSignal) => suppliersAnalyticsService.getByLocation(signal), [])),
    recent: useAnalyticsQuery(useCallback((signal: AbortSignal) => suppliersAnalyticsService.getRecent(RECENT_DAYS, signal), [])),
    topVariety: useAnalyticsQuery(useCallback((signal: AbortSignal) => suppliersAnalyticsService.getTopVariety(TOP_VARIETY, signal), [])),
  };
}
