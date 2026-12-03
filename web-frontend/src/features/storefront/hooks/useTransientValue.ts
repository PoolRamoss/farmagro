import { useCallback, useEffect, useState } from 'react';

/**
 * Holds a value for a short time (e.g. "added to cart" feedback). The reset
 * timer is cleared on change and on unmount, so no callback runs afterwards.
 */
export function useTransientValue<T>(durationMs: number) {
  const [value, setValue] = useState<T | null>(null);

  useEffect(() => {
    if (value === null) return undefined;
    const timerId = window.setTimeout(() => setValue(null), durationMs);
    return () => window.clearTimeout(timerId);
  }, [value, durationMs]);

  const show = useCallback((next: T) => setValue(next), []);

  return [value, show] as const;
}
