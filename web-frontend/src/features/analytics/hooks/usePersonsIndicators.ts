import { useCallback, useState } from 'react';
import { personsAnalyticsService } from '../services/personsAnalyticsService';
import type { PersonStatusFilter } from '../types/analytics.types';
import { useAnalyticsQuery } from './useAnalyticsQuery';

export const RECENT_DAY_OPTIONS = [7, 30, 90, 365] as const;

/** Indicators of the persons tab, with the role status filter and look-back window. */
export function usePersonsIndicators() {
  const [roleStatus, setRoleStatus] = useState<PersonStatusFilter>('all');
  const [recentDays, setRecentDays] = useState<number>(30);

  return {
    roleStatus,
    setRoleStatus,
    recentDays,
    setRecentDays,
    documentTypes: useAnalyticsQuery(useCallback((signal: AbortSignal) => personsAnalyticsService.getDocumentTypes(signal), [])),
    retention: useAnalyticsQuery(useCallback((signal: AbortSignal) => personsAnalyticsService.getClientRetention(signal), [])),
    roles: useAnalyticsQuery(useCallback((signal: AbortSignal) => personsAnalyticsService.getRoles(roleStatus, signal), [roleStatus])),
    locations: useAnalyticsQuery(useCallback((signal: AbortSignal) => personsAnalyticsService.getClientsByLocation(signal), [])),
    recent: useAnalyticsQuery(useCallback(
      (signal: AbortSignal) => personsAnalyticsService.getRecentRegistrations(recentDays, signal),
      [recentDays],
    )),
  };
}
