import type { ChartDatum } from '../components/charts/chart.types';
import type { Share } from '../types/analytics.types';
import { colorAt } from './analyticsLabels';

/** Maps distribution slices to chart data with readable labels and colors. */
export function toChartData(
  items: readonly Share[],
  getLabel: (key: string) => string,
  getColor: (key: string, index: number) => string = (_key, index) => colorAt(index),
): ChartDatum[] {
  return items.map((item, index) => ({ key: item.key, label: getLabel(item.key), value: item.total, color: getColor(item.key, index) }));
}

export function formatPercent(value: number): string {
  return `${value.toFixed(1)}%`;
}

/** Share of `part` in `total` as a percentage, 0 when total is 0. */
export function ratio(part: number, total: number): number {
  return total > 0 ? Math.round((part / total) * 1000) / 10 : 0;
}

/** Slice with the largest total, if any. */
export function topShare(items: readonly Share[]): Share | undefined {
  return items.reduce<Share | undefined>((best, item) => (!best || item.total > best.total ? item : best), undefined);
}
