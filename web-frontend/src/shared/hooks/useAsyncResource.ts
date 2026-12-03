import { useCallback, useEffect, useState } from 'react';
import { getErrorMessage, isCancelledError } from '../api/apiError';

export type ResourceStatus = 'loading' | 'success' | 'error';

interface ResourceState<T> {
  status: ResourceStatus;
  data: T;
  error: string | null;
}

/**
 * Loads remote data for a screen. Each run receives an AbortSignal: when the
 * loader changes (new filters) or the component unmounts, the previous request
 * is cancelled and its late response is ignored, so stale results never win.
 *
 * `loader` must be memoized (useCallback) with the filters it depends on.
 */
export function useAsyncResource<T>(loader: (signal: AbortSignal) => Promise<T>, initialData: T) {
  const [state, setState] = useState<ResourceState<T>>({
    status: 'loading',
    data: initialData,
    error: null,
  });
  const [reloadToken, setReloadToken] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    setState((previous) => ({ ...previous, status: 'loading', error: null }));

    loader(controller.signal)
      .then((data) => {
        if (!controller.signal.aborted) setState({ status: 'success', data, error: null });
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted || isCancelledError(error)) return;
        setState((previous) => ({ ...previous, status: 'error', error: getErrorMessage(error) }));
      });

    return () => controller.abort();
  }, [loader, reloadToken]);

  const reload = useCallback(() => setReloadToken((token) => token + 1), []);

  return { ...state, reload };
}
