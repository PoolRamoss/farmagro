import { useCallback, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import type { DateRange } from '../types/analytics.types';
import { getCurrentMonthRange, isDateKey } from '../utils/periods';

const FROM_PARAM = 'from';
const TO_PARAM = 'to';

/**
 * Date range of the analytics area, kept in the URL (`?from=&to=`) so it is
 * shared across tabs, survives reloads and can be bookmarked.
 */
export function useAnalyticsRange() {
  const [searchParams, setSearchParams] = useSearchParams();
  const fromParam = searchParams.get(FROM_PARAM);
  const toParam = searchParams.get(TO_PARAM);

  const range = useMemo<DateRange>(() => {
    const fallback = getCurrentMonthRange();
    const from = isDateKey(fromParam) ? fromParam : fallback.from;
    const to = isDateKey(toParam) ? toParam : fallback.to;
    return from <= to ? { from, to } : fallback;
  }, [fromParam, toParam]);

  const setRange = useCallback((next: DateRange) => {
    setSearchParams({ [FROM_PARAM]: next.from, [TO_PARAM]: next.to }, { replace: true });
  }, [setSearchParams]);

  return { range, setRange };
}
