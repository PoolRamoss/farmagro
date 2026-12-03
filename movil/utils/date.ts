const BUSINESS_TIME_ZONE = 'America/Lima';
const MS_PER_DAY = 24 * 60 * 60 * 1000;

/**
 * Current Lima wall-clock time as `yyyy-MM-ddTHH:mm:ss`. The backend stores LocalDateTime without a zone,
 * so sending `toISOString()` (UTC) would shift every sale five hours.
 */
export function nowAsBusinessDateTime(now: Date = new Date()): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: BUSINESS_TIME_ZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(now);
  const pick = (type: Intl.DateTimeFormatPartTypes) => parts.find((part) => part.type === type)?.value ?? '00';
  return `${pick('year')}-${pick('month')}-${pick('day')}T${pick('hour')}:${pick('minute')}:${pick('second')}`;
}

const BUSINESS_DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

/**
 * Sale dates typed or restored as text: true only for a `yyyy-MM-dd` value that exists in the calendar (no 2026-02-30)
 * and is not after today in Lima, so the backend never receives a malformed or future date.
 */
export function isValidBusinessDay(value: string, now: Date = new Date()): boolean {
  if (!BUSINESS_DATE_PATTERN.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00Z`);
  if (Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== value) return false;
  return value <= nowAsBusinessDateTime(now).slice(0, 10);
}

/** `yyyy-MM-dd` of a backend LocalDateTime string, or of now in Lima. */
function toBusinessDay(dateTime?: string): string {
  return (dateTime ?? nowAsBusinessDateTime()).slice(0, 10);
}

export function isBusinessToday(dateTime: string | undefined, now: Date = new Date()): boolean {
  return Boolean(dateTime) && toBusinessDay(dateTime) === nowAsBusinessDateTime(now).slice(0, 10);
}

/** Whole Lima calendar days from `now` until `isoDate` (negative when it already passed). */
export function daysUntil(isoDate: string, now: Date): number {
  const targetDay = isoDate.slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(targetDay)) return Number.NaN;
  const [targetYear, targetMonth, targetDate] = targetDay.split('-').map(Number);
  const [todayYear, todayMonth, todayDate] = nowAsBusinessDateTime(now).slice(0, 10).split('-').map(Number);
  const target = Date.UTC(targetYear, targetMonth - 1, targetDate);
  const today = Date.UTC(todayYear, todayMonth - 1, todayDate);
  return Math.round((target - today) / MS_PER_DAY);
}

export function getBusinessHour(now: Date = new Date()): number {
  return Number(nowAsBusinessDateTime(now).slice(11, 13));
}
