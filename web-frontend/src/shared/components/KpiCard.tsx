import styles from '../styles/RecordDetail.module.css';

interface KpiCardProps {
  label: string;
  value: string | number;
  color?: string;
}

export default function KpiCard({ label, value, color }: KpiCardProps) {
  return (
    <div className={styles.kpiCard}>
      <span className={styles.kpiLabel}>{label}</span>
      <span className={styles.kpiValue} style={color ? { color } : undefined}>{value}</span>
    </div>
  );
}
