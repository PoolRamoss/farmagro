import { formatCurrency } from '../utils/format';
import styles from '../styles/RecordDetail.module.css';

interface FinancialSummaryProps {
  subtotal: number;
  igv: number;
  total: number;
  discount?: number;
  totalLabel?: string;
}

export default function FinancialSummary({
  subtotal,
  igv,
  total,
  discount,
  totalLabel = 'Total',
}: FinancialSummaryProps) {
  return (
    <div className={styles.financialSummary}>
      <div className={styles.financialRow}>
        <span>Subtotal</span><span>{formatCurrency(subtotal)}</span>
      </div>
      {discount !== undefined && discount > 0 && (
        <div className={styles.financialRow}>
          <span>Descuento</span><span>- {formatCurrency(discount)}</span>
        </div>
      )}
      <div className={styles.financialRow}>
        <span>IGV (18%)</span><span>{formatCurrency(igv)}</span>
      </div>
      <div className={styles.financialTotal}>
        <span>{totalLabel}</span><span>{formatCurrency(total)}</span>
      </div>
    </div>
  );
}
