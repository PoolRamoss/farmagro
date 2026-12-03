import StatusBadge from '../../../shared/components/StatusBadge';
import { getCategoryLabel } from '../../../shared/constants/productCategories';
import { ACTIVE_STATUS_APPEARANCE } from '../../../shared/constants/transactionStatus';
import { getInitials } from '../../../shared/utils/format';
import type { Supplier } from '../types/supplier.types';
import styles from '../../../shared/styles/AdminPage.module.css';

const VISIBLE_CATEGORIES = 2;

interface SuppliersTableProps {
  suppliers: Supplier[];
  onEdit: (supplier: Supplier) => void;
  onToggleStatus: (supplier: Supplier) => void;
}

export default function SuppliersTable({ suppliers, onEdit, onToggleStatus }: SuppliersTableProps) {
  return (
    <div className={styles.tableScroll}>
      <table className={styles.table}>
        <thead>
          <tr>
            <th scope="col">Empresa</th>
            <th scope="col">Documento</th>
            <th scope="col">Contacto</th>
            <th scope="col">Categorías</th>
            <th scope="col">Estado</th>
            <th scope="col">Acciones</th>
          </tr>
        </thead>
        <tbody>
          {suppliers.map((supplier) => {
            const hiddenCategories = supplier.productCategories.length - VISIBLE_CATEGORIES;
            return (
              <tr key={supplier.id} className={supplier.status ? '' : styles.inactive}>
                <td>
                  <div className={styles.nameCell}>
                    <div className={styles.avatar} style={{ background: '#d8f3dc', color: '#1b4332', fontSize: 11 }} aria-hidden="true">
                      {getInitials(supplier.businessName)}
                    </div>
                    <div>
                      <div className={styles.name}>{supplier.businessName}</div>
                      <div className={styles.subtext}>{supplier.email}</div>
                    </div>
                  </div>
                </td>
                <td className={`${styles.mono} ${styles.nowrap}`}>{supplier.documentType} · {supplier.documentNumber}</td>
                <td>
                  <div>{supplier.contactName ?? '—'}</div>
                  <div className={styles.muted}>{supplier.phone}</div>
                </td>
                <td>
                  <div className={styles.tagList}>
                    {supplier.productCategories.slice(0, VISIBLE_CATEGORIES).map((category) => (
                      <span key={category} className={styles.tag}
                        style={{ background: '#d8f3dc', color: '#1b4332', borderColor: '#95d5b2' }}>
                        {getCategoryLabel(category)}
                      </span>
                    ))}
                    {hiddenCategories > 0 && <span className={styles.muted}>+{hiddenCategories}</span>}
                  </div>
                </td>
                <td>
                  <StatusBadge appearance={supplier.status ? ACTIVE_STATUS_APPEARANCE.active : ACTIVE_STATUS_APPEARANCE.inactive} />
                </td>
                <td>
                  <div className={styles.actions}>
                    <button type="button" className={styles.btnIcon} onClick={() => onEdit(supplier)}
                      aria-label={`Editar ${supplier.businessName}`} title="Editar">
                      <span aria-hidden="true">✏️</span>
                    </button>
                    <button
                      type="button"
                      className={`${styles.btnIcon} ${supplier.status ? styles.btnIconDanger : styles.btnIconRestore}`}
                      onClick={() => onToggleStatus(supplier)}
                      aria-label={`${supplier.status ? 'Desactivar' : 'Restaurar'} ${supplier.businessName}`}
                      title={supplier.status ? 'Desactivar' : 'Restaurar'}
                    >
                      <span aria-hidden="true">{supplier.status ? '🔴' : '🔁'}</span>
                    </button>
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
