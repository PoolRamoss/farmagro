import { useCallback } from 'react';
import { getErrorMessage } from '../api/apiError';
import type { NoticeTone } from './useNotice';

type Notify = (message: string, tone?: NoticeTone) => void;

interface MutationMessages {
  /** A function is read after the operation, so it can mention data the server assigned. */
  success: string | (() => string);
  failure: string;
}

/**
 * Runs a write operation and always communicates its outcome on the page:
 * a success notice plus a list refresh, or an error notice.
 * `rethrow` keeps the error flowing to a dialog that must stay open to retry.
 */
export function useMutationFeedback(notify: Notify, onSuccess: () => void) {
  return useCallback(
    async (operation: () => Promise<void>, messages: MutationMessages, options: { rethrow?: boolean } = {}) => {
      try {
        await operation();
        notify(typeof messages.success === 'function' ? messages.success() : messages.success, 'success');
        onSuccess();
      } catch (error) {
        notify(`${messages.failure} ${getErrorMessage(error)}`.trim(), 'error');
        if (options.rethrow) throw error;
      }
    },
    [notify, onSuccess],
  );
}
