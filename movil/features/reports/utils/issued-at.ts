import { nowAsBusinessDateTime } from '@/utils/date';

/** `dd/MM/yyyy HH:mm` in Lima time, for the report header. */
export function formatIssuedAt(now: Date = new Date()): string {
  const stamp = nowAsBusinessDateTime(now);
  const [year, month, day] = stamp.slice(0, 10).split('-');
  return `${day}/${month}/${year} ${stamp.slice(11, 16)} (hora de Lima)`;
}
