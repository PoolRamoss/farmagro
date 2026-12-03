import { useCallback, useEffect, useState } from 'react';
import { getErrorMessage, isCancelledError } from '@/services/api-error';

export type Fetcher<T> = (signal: AbortSignal) => Promise<T>;

export interface FetchState<T> {
  data: T;
  loading: boolean;
  refreshing: boolean;
  error: string | null;
  /** Reloads showing the full-screen loader (retry after an error). */
  refetch: () => void;
  /** Reloads keeping the current data visible (pull-to-refresh). */
  refresh: () => void;
}

interface SettledRequest<T> {
  fetcher: Fetcher<T> | null;
  attempt: number;
  data: T;
  error: string | null;
}

/**
 * Loads data with `fetcher` and aborts the request when the fetcher changes or the screen unmounts,
 * so a late response can never overwrite newer state. `fetcher` must be memoized with its inputs.
 *
 * Every screen that uses it shows three separate states: `loading` → LoadingState, `error` → ErrorState with a
 * «Reintentar» button wired to `refetch`, and an EmptyState (or an explicit "no hay…" text) when `data` is empty.
 * __tests__/screen-states.test.tsx renders a real screen through the three states and checks every remote screen.
 */
export function useFetch<T>(fetcher: Fetcher<T>, initialData: T): FetchState<T> {
  const [attempt, setAttempt] = useState(0);
  const [refreshing, setRefreshing] = useState(false);
  const [settled, setSettled] = useState<SettledRequest<T>>({ fetcher: null, attempt: -1, data: initialData, error: null });

  useEffect(() => {
    const controller = new AbortController();
    fetcher(controller.signal)
      .then((data) => {
        if (!controller.signal.aborted) setSettled({ fetcher, attempt, data, error: null });
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted || isCancelledError(error)) return;
        setSettled((previous) => ({ fetcher, attempt, data: previous.data, error: getErrorMessage(error) }));
      })
      .finally(() => {
        if (!controller.signal.aborted) setRefreshing(false);
      });
    return () => controller.abort();
  }, [fetcher, attempt]);

  const refetch = useCallback(() => setAttempt((current) => current + 1), []);
  const refresh = useCallback(() => {
    setRefreshing(true);
    setAttempt((current) => current + 1);
  }, []);

  const isSettled = settled.fetcher === fetcher && settled.attempt === attempt;
  return {
    data: settled.data,
    loading: !isSettled && !refreshing,
    refreshing,
    error: isSettled ? settled.error : null,
    refetch,
    refresh,
  };
}
