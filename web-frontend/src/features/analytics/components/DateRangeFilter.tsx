import { useId } from 'react';
import type { DateRange } from '../types/analytics.types';
import styles from '../Analytics.module.css';

interface DateRangeFilterProps {
  range: DateRange;
  onChange: (range: DateRange) => void;
}

/** From/to inputs that never allow an inverted range. */
export default function DateRangeFilter({ range, onChange }: DateRangeFilterProps) {
  const fromId = useId();
  const toId = useId();
  const hintId = useId();

  return (
    <div className={styles.rangeForm} role="group" aria-label="Rango de fechas" aria-describedby={hintId}>
      <label htmlFor={fromId} className={styles.rangeField}>
        Desde
        <input id={fromId} type="date" className={styles.rangeInput} value={range.from} max={range.to}
          onChange={(event) => event.target.value && onChange({ ...range, from: event.target.value })} />
      </label>
      <label htmlFor={toId} className={styles.rangeField}>
        Hasta
        <input id={toId} type="date" className={styles.rangeInput} value={range.to} min={range.from}
          onChange={(event) => event.target.value && onChange({ ...range, to: event.target.value })} />
      </label>
      <p id={hintId} className={styles.rangeHint}>
        Aplica a los totales de ventas y compras (con comparación vs. el periodo anterior) y a entregas por departamento.
      </p>
    </div>
  );
}
