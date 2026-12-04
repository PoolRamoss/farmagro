import { getCategoryLabel } from '@/constants/labels';

describe('getCategoryLabel', () => {
  it('shows the catalog categories in Spanish', () => {
    expect(getCategoryLabel('Herbicides')).toBe('Herbicidas');
    expect(getCategoryLabel('Fertilizers')).toBe('Fertilizantes');
    expect(getCategoryLabel('Biostimulants')).toBe('Bioestimulantes');
  });

  it('keeps a category the app does not know as it came', () => {
    expect(getCategoryLabel('Adjuvants')).toBe('Adjuvants');
  });
});
