import { useCallback, useRef, useState } from 'react';
import { getErrorMessage } from '@/services/api-error';

export interface AsyncActionState {
  pending: boolean;
  error: string | null;
  /** Runs `action` unless another run is in flight; resolves to false when it failed or was skipped. */
  run: (action: () => Promise<void>) => Promise<boolean>;
  clearError: () => void;
}

/** Guards writes against double taps and keeps the last error for the screen to show. */
export function useAsyncAction(): AsyncActionState {
  const inFlight = useRef(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const run = useCallback(async (action: () => Promise<void>) => {
    if (inFlight.current) return false;
    inFlight.current = true;
    setPending(true);
    setError(null);
    try {
      await action();
      return true;
    } catch (caught) {
      setError(getErrorMessage(caught));
      return false;
    } finally {
      inFlight.current = false;
      setPending(false);
    }
  }, []);

  const clearError = useCallback(() => setError(null), []);

  return { pending, error, run, clearError };
}
