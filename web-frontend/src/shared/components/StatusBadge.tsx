import type { StatusAppearance } from '../constants/transactionStatus';
import styles from '../styles/AdminPage.module.css';

interface StatusBadgeProps {
  appearance: StatusAppearance;
  label?: string;
}

export default function StatusBadge({ appearance, label }: StatusBadgeProps) {
  return (
    <span className={styles.statusBadge} style={{ background: appearance.background, color: appearance.color }}>
      <span className={styles.dot} style={{ background: appearance.color }} aria-hidden="true" />
      {label ?? appearance.label}
    </span>
  );
}
