let fallbackCounter = 0;

/** Stable client-side identifier for editable rows that have no database id yet. */
export function createClientId(prefix = 'row'): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}-${crypto.randomUUID()}`;
  }
  fallbackCounter += 1;
  return `${prefix}-${Date.now()}-${fallbackCounter}`;
}
