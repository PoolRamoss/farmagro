import { todayBusinessDateKey } from '../../../shared/utils/date';
import type { DateRange } from '../types/analytics.types';

const DAY_MS = 24 * 60 * 60 * 1000;
const DATE_KEY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

function toUtcDate(key: string): Date {
  return new Date(`${key}T00:00:00Z`);
}

function toKey(date: Date): string {
  return date.toISOString().slice(0, 10);
}

export function isDateKey(value: string | null | undefined): value is string {
  return Boolean(value && DATE_KEY_PATTERN.test(value) && !Number.isNaN(toUtcDate(value).getTime()));
}

/** First day of the current business month up to today. */
export function getCurrentMonthRange(today: string = todayBusinessDateKey()): DateRange {
  return { from: `${today.slice(0, 7)}-01`, to: today };
}

/** Period of the same length that ends the day before `range.from`. */
export function getPreviousRange(range: DateRange): DateRange {
  const from = toUtcDate(range.from);
  const to = toUtcDate(range.to);
  const lengthDays = Math.round((to.getTime() - from.getTime()) / DAY_MS) + 1;
  const previousTo = new Date(from.getTime() - DAY_MS);
  const previousFrom = new Date(previousTo.getTime() - (lengthDays - 1) * DAY_MS);
  return { from: toKey(previousFrom), to: toKey(previousTo) };
}

/** Relative change in percent, or null when there is no previous value to compare. */
export function percentChange(current: number, previous: number): number | null {
  if (!Number.isFinite(previous) || previous === 0) return null;
  return Math.round(((current - previous) / previous) * 1000) / 10;
}
