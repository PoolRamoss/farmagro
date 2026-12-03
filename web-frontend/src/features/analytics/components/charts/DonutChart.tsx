import { formatInteger, type ChartDatum, type ValueFormatter } from './chart.types';
import ChartDataTable from './ChartDataTable';
import styles from './Charts.module.css';

const RADIUS = 42;
const STROKE = 16;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

interface DonutChartProps {
  title: string;
  data: ChartDatum[];
  centerValue: string;
  centerLabel: string;
  formatValue?: ValueFormatter;
}

/** Donut with legend and percentages; each arc is a dashed circle segment. */
export default function DonutChart({ title, data, centerValue, centerLabel, formatValue = formatInteger }: DonutChartProps) {
  const total = data.reduce((sum, datum) => sum + datum.value, 0);
  let offset = 0;
  const arcs = data.map((datum) => {
    const length = total > 0 ? (datum.value / total) * CIRCUMFERENCE : 0;
    const arc = { ...datum, length, offset };
    offset += length;
    return arc;
  });

  const percentage = (value: number) => (total > 0 ? `${((value / total) * 100).toFixed(1)}%` : '0%');

  return (
    <figure className={styles.donutLayout}>
      <div className={styles.donutGraphic}>
        <svg viewBox="0 0 120 120" role="img" aria-label={`${title}: ${data.map((d) => `${d.label} ${percentage(d.value)}`).join(', ')}`}>
          <circle cx="60" cy="60" r={RADIUS} fill="none" stroke="var(--agro-mist)" strokeWidth={STROKE} />
          {arcs.map((arc) => (
            <circle
              key={arc.key}
              cx="60"
              cy="60"
              r={RADIUS}
              fill="none"
              stroke={arc.color}
              strokeWidth={STROKE}
              strokeDasharray={`${arc.length} ${CIRCUMFERENCE - arc.length}`}
              strokeDashoffset={-arc.offset}
              transform="rotate(-90 60 60)"
            />
          ))}
        </svg>
        <div className={styles.donutCenter} aria-hidden="true">
          <span className={styles.donutValue}>{centerValue}</span>
          <span className={styles.donutLabel}>{centerLabel}</span>
        </div>
      </div>
      <ul className={styles.legend} aria-hidden="true">
        {data.map((datum) => (
          <li key={datum.key} className={styles.legendItem}>
            <span className={styles.legendDot} style={{ background: datum.color }} />
            <span className={styles.legendLabel}>{datum.label}</span>
            <span className={styles.legendValue}>{percentage(datum.value)}</span>
          </li>
        ))}
      </ul>
      <ChartDataTable caption={title} data={data} formatValue={formatValue} />
    </figure>
  );
}
