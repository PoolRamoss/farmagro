import StatusBadge from '../../../shared/components/StatusBadge';
import { TRANSACTION_STATUS, TRANSACTION_STATUS_CONFIG } from '../../../shared/constants/transactionStatus';
import { formatCurrency, formatDateTime } from '../../../shared/utils/format';
import { getChannelLabel, VOUCHER_LABELS } from '../constants/saleOptions';
import type { Sale } from '../types/sale.types';
import styles from '../../../shared/styles/AdminPage.module.css';

interface SalesTableProps {
  sales: Sale[];
  onView: (sale: Sale) => void;
  onEdit: (sale: Sale) => void;
  onPay: (sale: Sale) => void;
  onCancel: (sale: Sale) => void;
  onRestore: (sale: Sale) => void;
}

export default function SalesTable({ sales, onView, onEdit, onPay, onCancel, onRestore }: SalesTableProps) {
  return (
    <div className={styles.tableScroll}>
      <table className={styles.table}>
        <thead>
          <tr>
            <th scope="col">#</th>
            <th scope="col">Comprobante</th>
            <th scope="col">Cliente</th>
            <th scope="col">Canal</th>
            <th scope="col">Fecha</th>
            <th scope="col">Total</th>
            <th scope="col">Estado</th>
            <th scope="col">Acciones</th>
          </tr>
        </thead>
        <tbody>
          {sales.map((sale) => (
            <tr key={sale.idSale} className={sale.status === TRANSACTION_STATUS.cancelled ? styles.inactive : ''}>
              <td className={`${styles.mono} ${styles.muted}`}>#{sale.idSale}</td>
              <td>
                <div className={styles.strong}>{sale.invoiceNumber}</div>
                <div className={styles.muted}>{sale.voucherType ? VOUCHER_LABELS[sale.voucherType] : '—'}</div>
              </td>
              <td>
                <div className={styles.mono}>{sale.mongoIdCustomer}</div>
                <div className={styles.muted}>Vend: {sale.mongoIdUser}</div>
              </td>
              <td className={styles.nowrap}>{getChannelLabel(sale.salesChannel)}</td>
              <td className={`${styles.muted} ${styles.nowrap}`}>{formatDateTime(sale.saleDate)}</td>
              <td>
                <div className={styles.amount}>{formatCurrency(sale.total)}</div>
                {sale.discount > 0 && <div className={styles.muted}>-{formatCurrency(sale.discount)} desc.</div>}
              </td>
              <td><StatusBadge appearance={TRANSACTION_STATUS_CONFIG[sale.status]} /></td>
              <td>
                <div className={styles.actions}>
                  <button type="button" className={styles.btnIcon} onClick={() => onView(sale)}
                    aria-label={`Ver detalle de la venta ${sale.invoiceNumber}`} title="Ver detalle">
                    <span aria-hidden="true">👁️</span>
                  </button>
                  {sale.status === TRANSACTION_STATUS.pending && (
                    <>
                      <button type="button" className={styles.btnIcon} onClick={() => onEdit(sale)}
                        aria-label={`Editar la venta ${sale.invoiceNumber}`} title="Editar">
                        <span aria-hidden="true">✏️</span>
                      </button>
                      <button type="button" className={`${styles.btnIcon} ${styles.btnIconRestore}`} onClick={() => onPay(sale)}
                        aria-label={`Marcar como pagada la venta ${sale.invoiceNumber}`} title="Marcar pagado">
                        <span aria-hidden="true">✅</span>
                      </button>
                      <button type="button" className={`${styles.btnIcon} ${styles.btnIconDanger}`} onClick={() => onCancel(sale)}
                        aria-label={`Anular la venta ${sale.invoiceNumber}`} title="Anular">
                        <span aria-hidden="true">🚫</span>
                      </button>
                    </>
                  )}
                  {sale.status === TRANSACTION_STATUS.cancelled && (
                    <button type="button" className={`${styles.btnIcon} ${styles.btnIconRestore}`} onClick={() => onRestore(sale)}
                      aria-label={`Restaurar la venta ${sale.invoiceNumber}`} title="Restaurar">
                      <span aria-hidden="true">🔁</span>
                    </button>
                  )}
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
