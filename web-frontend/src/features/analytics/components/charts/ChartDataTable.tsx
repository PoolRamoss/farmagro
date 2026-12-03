import type { ChartDatum, ValueFormatter } from './chart.types';

interface ChartDataTableProps {
  caption: string;
  data: ChartDatum[];
  formatValue: ValueFormatter;
  valueHeader?: string;
}

/** Screen-reader equivalent of a chart: the same values as an accessible table. */
export default function ChartDataTable({ caption, data, formatValue, valueHeader = 'Valor' }: ChartDataTableProps) {
  // The wrapper carries the hiding class: a <table> never shrinks below its
  // content size, so hiding the table itself leaves a full-size absolute box.
  return (
    <div className="visually-hidden">
      <table>
        <caption>{caption}</caption>
        <thead>
          <tr><th scope="col">Categoría</th><th scope="col">{valueHeader}</th></tr>
        </thead>
        <tbody>
          {data.map((datum) => (
            <tr key={datum.key}><th scope="row">{datum.label}</th><td>{formatValue(datum.value)}</td></tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
