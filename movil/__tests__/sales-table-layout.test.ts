import { getSalesTableLayout, SALES_TABLE_MIN_WIDTH } from '@/features/reports/utils/sales-table-layout';

describe('sales table on different screen sizes', () => {
  it.each([
    { screen: 'a 360 dp phone', width: 360, fontScale: 1, layout: 'stacked' },
    { screen: 'a 414 dp phone in portrait', width: 414, fontScale: 1, layout: 'stacked' },
    { screen: 'a window 1 dp narrower than the minimum width', width: SALES_TABLE_MIN_WIDTH - 1, fontScale: 1, layout: 'stacked' },
    { screen: 'a window exactly at the minimum width', width: SALES_TABLE_MIN_WIDTH, fontScale: 1, layout: 'columns' },
    { screen: 'a phone in landscape', width: 800, fontScale: 1, layout: 'columns' },
    { screen: 'a tablet or desktop browser', width: 1280, fontScale: 1, layout: 'columns' },
    { screen: 'a landscape phone with a 150 % system font', width: 800, fontScale: 1.5, layout: 'stacked' },
    { screen: 'a desktop browser with a 150 % system font', width: 1280, fontScale: 1.5, layout: 'columns' },
  ] as const)('$screen shows the sales as $layout so no value is cut', ({ width, fontScale, layout }) => {
    expect(getSalesTableLayout(width, fontScale)).toBe(layout);
  });

  it('never widens the table when the system font is smaller than normal', () => {
    expect(getSalesTableLayout(SALES_TABLE_MIN_WIDTH - 1, 0.85)).toBe('stacked');
  });
});
