/** One value plotted by a chart. */
export interface ChartDatum {
  key: string;
  label: string;
  value: number;
  color: string;
}

export type ValueFormatter = (value: number) => string;

export const formatInteger: ValueFormatter = (value) => new Intl.NumberFormat('es-PE').format(value);
