import { useCallback, useEffect, useState } from 'react';

export type NoticeTone = 'success' | 'error' | 'info';

export interface NoticeMessage {
  id: number;
  message: string;
  tone: NoticeTone;
}

const DEFAULT_DURATION_MS = 4000;

/**
 * Temporary feedback banner. The hide timer lives in an effect, so it is
 * cleared when a new notice replaces it or when the screen unmounts.
 */
export function useNotice(durationMs = DEFAULT_DURATION_MS) {
  const [notice, setNotice] = useState<NoticeMessage | null>(null);

  useEffect(() => {
    if (!notice) return undefined;
    const timerId = window.setTimeout(() => setNotice(null), durationMs);
    return () => window.clearTimeout(timerId);
  }, [notice, durationMs]);

  const notify = useCallback((message: string, tone: NoticeTone = 'success') => {
    setNotice({ id: Date.now(), message, tone });
  }, []);

  const dismiss = useCallback(() => setNotice(null), []);

  return { notice, notify, dismiss };
}
