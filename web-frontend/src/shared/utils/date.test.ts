import { describe, expect, it } from 'vitest';
import { isWithinDateRange, nowAsBusinessDateTime, parseApiDate, toBusinessDateKey } from './date';

describe('business dates (America/Lima)', () => {
  it('keeps the Peruvian calendar day for instants close to midnight UTC', () => {
    // 03:30 UTC on Nov 13 is still 22:30 on Nov 12 in Lima.
    expect(toBusinessDateKey('2026-11-13T03:30:00Z')).toBe('2026-11-12');
  });

  it('treats zone-less backend LocalDateTime values as Lima wall-clock time', () => {
    expect(toBusinessDateKey('2026-11-12T23:45:00')).toBe('2026-11-12');
    expect(parseApiDate('2026-11-12T23:45:00')?.toISOString()).toBe('2026-11-13T04:45:00.000Z');
  });

  it('formats the current instant as a LocalDateTime in Lima', () => {
    expect(nowAsBusinessDateTime(new Date('2026-11-13T03:30:15Z'))).toBe('2026-11-12T22:30:15');
  });

  it('filters by inclusive business-day ranges', () => {
    expect(isWithinDateRange('2026-11-13T03:30:00Z', '2026-11-12', '2026-11-12')).toBe(true);
    expect(isWithinDateRange('2026-11-13T05:30:00Z', '', '2026-11-12')).toBe(false);
    expect(isWithinDateRange(undefined, '2026-11-01', '')).toBe(false);
    expect(isWithinDateRange(undefined, '', '')).toBe(true);
  });
});
