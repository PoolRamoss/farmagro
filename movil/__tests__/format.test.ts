import { formatDate, formatDateTime, formatLongDate } from '../utils/format';

describe('date formatting in Lima time', () => {
  const originalTimeZone = process.env.TZ;

  afterEach(() => {
    process.env.TZ = originalTimeZone;
  });

  it('preserves calendar dates for date-only values across browser time zones', () => {
    process.env.TZ = 'Pacific/Honolulu';
    expect(formatDate('2026-11-13')).toBe('13/11/2026');
  });

  it('interprets SQL LocalDateTime values as Lima time', () => {
    process.env.TZ = 'Asia/Tokyo';
    expect(formatDateTime('2026-11-13T00:15:00')).toContain('13-nov.');
  });

  it('formats the dashboard date in Lima time', () => {
    process.env.TZ = 'Asia/Tokyo';
    expect(formatLongDate(new Date('2026-11-13T02:00:00Z'))).toContain('jueves, 12 de noviembre');
  });
});
