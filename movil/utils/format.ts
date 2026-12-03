const LOCALE = 'es-PE';
const CURRENCY_SYMBOL = 'S/';
const MISSING_VALUE = '—';
const MAX_INITIALS = 2;
const TIME_ZONE = 'America/Lima';

function parseApiDate(value: string): Date {
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) return new Date(`${value}T12:00:00-05:00`);
  // SQL Server LocalDateTime values have no offset; interpret them as Lima time.
  const normalized = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?$/.test(value)
    ? `${value}-05:00`
    : value;
  return new Date(normalized);
}

export function formatCurrency(amount: number | undefined): string {
  if (amount === undefined || !Number.isFinite(amount)) return MISSING_VALUE;
  return `${CURRENCY_SYMBOL} ${amount.toFixed(2)}`;
}

export function formatDate(isoDate: string | undefined): string {
  if (!isoDate) return MISSING_VALUE;
  const date = parseApiDate(isoDate);
  return Number.isNaN(date.getTime()) ? MISSING_VALUE : date.toLocaleDateString(LOCALE, { timeZone: TIME_ZONE });
}

export function formatDateTime(isoDate: string | undefined): string {
  if (!isoDate) return MISSING_VALUE;
  const date = parseApiDate(isoDate);
  return Number.isNaN(date.getTime())
    ? MISSING_VALUE
    : date.toLocaleString(LOCALE, {
        day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit', timeZone: TIME_ZONE,
      });
}

export function formatLongDate(date: Date): string {
  return date.toLocaleDateString(LOCALE, { weekday: 'long', day: 'numeric', month: 'long', timeZone: TIME_ZONE });
}

/** Up to two uppercase initials; "?" when the name is empty. */
export function getInitials(fullName: string): string {
  const initials = fullName
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, MAX_INITIALS)
    .map((word) => word.charAt(0).toUpperCase())
    .join('');
  return initials || '?';
}

export function getFirstWord(text: string): string {
  return text.trim().split(/\s+/)[0] ?? '';
}
