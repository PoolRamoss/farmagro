import type { ResourceStatus } from '../../../shared/hooks/useAsyncResource';
import { formatResourceValue } from '../../../shared/utils/format';
import styles from '../Analytics.module.css';

interface StatCardProps {
  label: string;
  value: string;
  icon: string;
  status: ResourceStatus;
  /** Relative change versus the previous period, in percent. */
  delta?: number | null;
  /** Whether a decrease is good news (e.g. churn rate). */
  invertDelta?: boolean;
  hint?: string;
}

/** KPI tile with optional comparison against the previous period. The value shown while loading or after an error comes from formatResourceValue. */
export default function StatCard({ label, value, icon, status, delta, invertDelta = false, hint }: StatCardProps) {
  const hasDelta = typeof delta === 'number';
  const positive = hasDelta && (invertDelta ? delta < 0 : delta >= 0);
  const displayValue = formatResourceValue(status, value);

  return (
    <article className={styles.statCard} aria-busy={status === 'loading'}>
      <div className={styles.statHeader}>
        <span className={styles.statIcon} aria-hidden="true">{icon}</span>
        <h2 className={styles.statLabel}>{label}</h2>
      </div>
      <p className={styles.statValue}>{displayValue}</p>
      {status === 'error' && <p className={styles.statHint} role="alert">No disponible</p>}
      {status === 'success' && hasDelta && (
        <p className={`${styles.statDelta} ${positive ? styles.deltaUp : styles.deltaDown}`}>
          <span aria-hidden="true">{delta >= 0 ? '↑' : '↓'}</span> {Math.abs(delta).toFixed(1)}%
          <span className={styles.statHint}> vs. periodo anterior</span>
        </p>
      )}
      {status === 'success' && !hasDelta && hint && <p className={styles.statHint}>{hint}</p>}
    </article>
  );
}
