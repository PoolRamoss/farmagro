/**
 * Returns the route param only when it is a single value matching `pattern`.
 * Expo Router params are untrusted strings (or arrays when repeated), so they are validated before use.
 */
export function readIdParam(value: string | string[] | undefined, pattern: RegExp): string | null {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  return pattern.test(trimmed) ? trimmed : null;
}
