import StatusBadge from '../../../shared/components/StatusBadge';
import { TRANSACTION_STATUS, TRANSACTION_STATUS_CONFIG } from '../../../shared/constants/transactionStatus';
import { formatCurrency, formatDate } from '../../../shared/utils/format';
import type { Purchase } from '../types/purchase.types';
import styles from '../../../shared/styles/AdminPage.module.css';

interface PurchasesTableProps {
  purchases: Purchase[];
  getSupplierName: (supplierId: string) => string;
  onView: (purchase: Purchase) => void;
  onEdit: (purchase: Purchase) => void;
  onCancel: (purchase: Purchase) => void;
  onRestore: (purchase: Purchase) => void;
}

export default function PurchasesTable({ purchases, getSupplierName, onView, onEdit, onCancel, onRestore }: PurchasesTableProps) {
  return (
    <div className={styles.tableScroll}>
      <table className={styles.table}>
        <thead>
          <tr>
            <th scope="col">#</th>
            <th scope="col">Comprobante</th>
            <th scope="col">Proveedor</th>
            <th scope="col">F. compra</th>
            <th scope="col">F. entrega</th>
            <th scope="col">Total</th>
            <th scope="col">Estado</th>
            <th scope="col">Acciones</th>
          </tr>
        </thead>
        <tbody>
          {purchases.map((purchase) => (
            <tr key={purchase.idPurchase} className={purchase.status === TRANSACTION_STATUS.cancelled ? styles.inactive : ''}>
              <td className={`${styles.mono} ${styles.muted}`}>#{purchase.idPurchase}</td>
              <td className={styles.strong}>{purchase.invoiceNumber}</td>
              <td>
                <div>{getSupplierName(purchase.mongoIdSupplier)}</div>
                <div className={`${styles.mono} ${styles.muted}`}>{purchase.mongoIdSupplier}</div>
              </td>
              <td className={`${styles.muted} ${styles.nowrap}`}>{formatDate(purchase.purchaseDate)}</td>
              <td className={`${styles.muted} ${styles.nowrap}`}>{formatDate(purchase.expectedDeliveryDate)}</td>
              <td className={styles.amount}>{formatCurrency(purchase.total)}</td>
              <td><StatusBadge appearance={TRANSACTION_STATUS_CONFIG[purchase.status]} /></td>
              <td>
                <div className={styles.actions}>
                  <button type="button" className={styles.btnIcon} onClick={() => onView(purchase)}
                    aria-label={`Ver detalle de la compra ${purchase.invoiceNumber}`} title="Ver detalle">
                    <span aria-hidden="true">👁️</span>
                  </button>
                  {purchase.status === TRANSACTION_STATUS.cancelled ? (
                    <button type="button" className={`${styles.btnIcon} ${styles.btnIconRestore}`} onClick={() => onRestore(purchase)}
                      aria-label={`Restaurar la compra ${purchase.invoiceNumber}`} title="Restaurar">
                      <span aria-hidden="true">🔁</span>
                    </button>
                  ) : (
                    <>
                      <button type="button" className={styles.btnIcon} onClick={() => onEdit(purchase)}
                        aria-label={`Editar la compra ${purchase.invoiceNumber}`} title="Editar">
                        <span aria-hidden="true">✏️</span>
                      </button>
                      <button type="button" className={`${styles.btnIcon} ${styles.btnIconDanger}`} onClick={() => onCancel(purchase)}
                        aria-label={`Anular la compra ${purchase.invoiceNumber}`} title="Anular">
                        <span aria-hidden="true">🚫</span>
                      </button>
                    </>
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
