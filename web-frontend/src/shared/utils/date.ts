/**
 * Business dates follow the store's time zone (Peru), never the browser's UTC offset.
 * The backend stores `LocalDateTime` values without zone, so we send local wall-clock time.
 */
export const BUSINESS_TIME_ZONE = 'America/Lima';

const DATE_KEY_FORMATTER = new Intl.DateTimeFormat('en-CA', {
  timeZone: BUSINESS_TIME_ZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

const DATE_TIME_PARTS_FORMATTER = new Intl.DateTimeFormat('en-CA', {
  timeZone: BUSINESS_TIME_ZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  hourCycle: 'h23',
});

/** Matches backend `LocalDateTime` strings, which carry no zone information. */
const LOCAL_DATE_TIME_PATTERN = /^\d{4}-\d{2}-\d{2}(T\d{2}:\d{2}(:\d{2}(\.\d+)?)?)?$/;

/** Parses API dates: zoned ISO strings as-is, zone-less strings as business-local time. */
export function parseApiDate(value: string | null | undefined): Date | null {
  if (!value) return null;
  if (LOCAL_DATE_TIME_PATTERN.test(value)) {
    const [datePart, timePart = '00:00:00'] = value.split('T');
    const parsed = new Date(`${datePart}T${timePart.slice(0, 8).padEnd(8, ':00')}-05:00`);
    return Number.isNaN(parsed.getTime()) ? null : parsed;
  }
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

/** Returns the business calendar day (`YYYY-MM-DD`) of an API date. */
export function toBusinessDateKey(value: string | Date | null | undefined): string | null {
  const date = value instanceof Date ? value : parseApiDate(value);
  return date ? DATE_KEY_FORMATTER.format(date) : null;
}

/** Current business date and time formatted as a backend `LocalDateTime`. */
export function nowAsBusinessDateTime(now: Date = new Date()): string {
  const parts = Object.fromEntries(
    DATE_TIME_PARTS_FORMATTER.formatToParts(now).map((part) => [part.type, part.value]),
  );
  return `${parts.year}-${parts.month}-${parts.day}T${parts.hour}:${parts.minute}:${parts.second}`;
}

export function todayBusinessDateKey(now: Date = new Date()): string {
  return DATE_KEY_FORMATTER.format(now);
}

/** Inclusive range check on business calendar days; empty bounds are ignored. */
export function isWithinDateRange(value: string | undefined, from: string, to: string): boolean {
  if (!from && !to) return true;
  const key = toBusinessDateKey(value);
  if (!key) return false;
  if (from && key < from) return false;
  if (to && key > to) return false;
  return true;
}
