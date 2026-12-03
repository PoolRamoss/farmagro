/**
 * Responsive rule of the sales table in Reportes: the six columns (invoice, date, total, status, payment, channel)
 * are only drawn when the window is at least SALES_TABLE_MIN_WIDTH wide. On a phone, in a narrow web window or with a
 * large system font, each sale is drawn as a stacked card whose text wraps, so no value is ever cut.
 */
export type SalesTableLayout = 'columns' | 'stacked';

/** Window width (dp) from which every column fits on one line: the invoice column gets about 115 dp. */
export const SALES_TABLE_MIN_WIDTH = 600;

/** Layout for a window `width` (dp) and the system `fontScale`: a larger font narrows the usable width. */
export function getSalesTableLayout(width: number, fontScale = 1): SalesTableLayout {
  const usableWidth = width / Math.max(fontScale, 1);
  return usableWidth >= SALES_TABLE_MIN_WIDTH ? 'columns' : 'stacked';
}
