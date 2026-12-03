import type { ResourceStatus } from '../hooks/useAsyncResource';
import { BUSINESS_TIME_ZONE, parseApiDate } from './date';

const LOCALE = 'es-PE';
const EMPTY_VALUE = '—';
const LOADING_VALUE = '...';

const currencyFormatter = new Intl.NumberFormat(LOCALE, {
  style: 'currency',
  currency: 'PEN',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const dateFormatter = new Intl.DateTimeFormat(LOCALE, {
  timeZone: BUSINESS_TIME_ZONE,
  day: '2-digit',
  month: 'short',
  year: 'numeric',
});

const dateTimeFormatter = new Intl.DateTimeFormat(LOCALE, {
  timeZone: BUSINESS_TIME_ZONE,
  day: '2-digit',
  month: 'short',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
});

/** Formats an amount in soles (`S/ 1,234.50`). */
export function formatCurrency(amount: number | null | undefined): string {
  if (amount === null || amount === undefined || !Number.isFinite(amount)) return EMPTY_VALUE;
  return currencyFormatter.format(amount);
}

/** Calendar date only — used for every list and detail that shows a day. */
export function formatDate(value: string | null | undefined): string {
  const date = parseApiDate(value);
  return date ? dateFormatter.format(date) : EMPTY_VALUE;
}

/** Date with time — used for events whose hour matters (sales, deliveries, stock moves). */
export function formatDateTime(value: string | null | undefined): string {
  const date = parseApiDate(value);
  return date ? dateTimeFormatter.format(date) : EMPTY_VALUE;
}

export function formatCount(count: number, singular: string, plural: string): string {
  return `${count} ${count === 1 ? singular : plural}`;
}

export function getInitials(...words: Array<string | undefined>): string {
  return words
    .flatMap((word) => (word ?? '').trim().split(/\s+/))
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word.charAt(0))
    .join('')
    .toUpperCase();
}

export function truncate(text: string, maxLength: number): string {
  return text.length > maxLength ? `${text.slice(0, maxLength)}...` : text;
}

/**
 * Value shown by a counter that depends on an async resource: `...` while it loads, `—` when the load
 * failed and the value itself once it arrives. Hooks call it so that screens only render the result.
 */
export function formatResourceValue(status: ResourceStatus, value: string | number): string | number {
  if (status === 'loading') return LOADING_VALUE;
  return status === 'error' ? EMPTY_VALUE : value;
}
