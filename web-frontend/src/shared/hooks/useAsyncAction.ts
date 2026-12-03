import { useCallback, useRef, useState } from 'react';
import { getErrorMessage } from '../api/apiError';

/** Mutually exclusive states of a write operation (save, import, checkout...). */
export type ActionState =
  | { status: 'idle' }
  | { status: 'pending' }
  | { status: 'error'; message: string };

/**
 * Runs a write operation once at a time. While pending, further calls are
 * ignored (no duplicate submits); a failure is kept so the form can show it
 * and the user can retry with the same values.
 */
export function useAsyncAction() {
  const [state, setState] = useState<ActionState>({ status: 'idle' });
  const pendingRef = useRef(false);

  const run = useCallback(async (action: () => Promise<void>): Promise<boolean> => {
    if (pendingRef.current) return false;
    pendingRef.current = true;
    setState({ status: 'pending' });
    try {
      await action();
      setState({ status: 'idle' });
      return true;
    } catch (error) {
      setState({ status: 'error', message: getErrorMessage(error) });
      return false;
    } finally {
      pendingRef.current = false;
    }
  }, []);

  const reset = useCallback(() => setState({ status: 'idle' }), []);

  return {
    state,
    run,
    reset,
    isPending: state.status === 'pending',
    error: state.status === 'error' ? state.message : null,
  };
}
