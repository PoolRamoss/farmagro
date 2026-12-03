import { formatInteger, type ChartDatum, type ValueFormatter } from './chart.types';
import ChartDataTable from './ChartDataTable';
import styles from './Charts.module.css';

interface ColumnChartProps {
  title: string;
  data: ChartDatum[];
  formatValue?: ValueFormatter;
}

/** Vertical bars scaled to the largest value, with values on top. */
export default function ColumnChart({ title, data, formatValue = formatInteger }: ColumnChartProps) {
  const max = Math.max(...data.map((datum) => datum.value), 0);

  return (
    <figure className={styles.columnChart}>
      <div className={styles.columns} role="img" aria-label={`${title}: ${data.map((d) => `${d.label} ${formatValue(d.value)}`).join(', ')}`}>
        {data.map((datum) => (
          <div key={datum.key} className={styles.column} aria-hidden="true">
            <span className={styles.columnValue}>{formatValue(datum.value)}</span>
            <div className={styles.columnTrack}>
              <div className={styles.columnBar} style={{ height: `${max > 0 ? (datum.value / max) * 100 : 0}%`, background: datum.color }} />
            </div>
            <span className={styles.columnLabel} title={datum.label}>{datum.label}</span>
          </div>
        ))}
      </div>
      <ChartDataTable caption={title} data={data} formatValue={formatValue} />
    </figure>
  );
}
