import { summaryValueFontSize } from '@/components/common/summary-card';
import { FONT_SIZE } from '@/constants/theme';

describe('summaryValueFontSize', () => {
  it('keeps the large figure for short values and shrinks long amounts so they are not cut', () => {
    expect(summaryValueFontSize('48')).toBe(FONT_SIZE.xl);
    expect(summaryValueFontSize('S/ 38.00')).toBe(FONT_SIZE.xl);
    expect(summaryValueFontSize('S/ 18195.37')).toBe(FONT_SIZE.md);
  });
});
