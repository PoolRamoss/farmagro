import { formatInteger, type ChartDatum, type ValueFormatter } from './chart.types';
import ChartDataTable from './ChartDataTable';
import styles from './Charts.module.css';

interface BarListProps {
  title: string;
  data: ChartDatum[];
  formatValue?: ValueFormatter;
  /** Optional secondary text per row, e.g. a percentage. */
  formatHint?: (datum: ChartDatum) => string;
}

/** Horizontal bars with label and value; good for rankings and long labels. */
export default function BarList({ title, data, formatValue = formatInteger, formatHint }: BarListProps) {
  const max = Math.max(...data.map((datum) => datum.value), 0);

  return (
    <figure className={styles.barList}>
      <ul className={styles.barRows} role="img" aria-label={`${title}: ${data.map((d) => `${d.label} ${formatValue(d.value)}`).join(', ')}`}>
        {data.map((datum) => (
          <li key={datum.key} className={styles.barRow} aria-hidden="true">
            <span className={styles.barLabel} title={datum.label}>{datum.label}</span>
            <span className={styles.barTrack}>
              <span className={styles.barFill} style={{ width: `${max > 0 ? (datum.value / max) * 100 : 0}%`, background: datum.color }} />
            </span>
            <span className={styles.barValue}>
              {formatValue(datum.value)}
              {formatHint && <span className={styles.barHint}> {formatHint(datum)}</span>}
            </span>
          </li>
        ))}
      </ul>
      <ChartDataTable caption={title} data={data} formatValue={formatValue} />
    </figure>
  );
}
