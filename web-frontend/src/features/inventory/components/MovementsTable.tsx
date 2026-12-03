import { formatCurrency, formatDateTime } from '../../../shared/utils/format';
import { MOVEMENT_CONFIG } from '../constants/movementConfig';
import type { InventoryMovement } from '../types/inventory.types';
import styles from '../../../shared/styles/AdminPage.module.css';

interface MovementsTableProps {
  movements: InventoryMovement[];
}

export default function MovementsTable({ movements }: MovementsTableProps) {
  return (
    <div className={styles.tableScroll}>
      <table className={styles.table}>
        <thead>
          <tr>
            <th scope="col">Tipo</th>
            <th scope="col">Producto</th>
            <th scope="col">Presentación / lote</th>
            <th scope="col">Cantidad</th>
            <th scope="col">Costo unit.</th>
            <th scope="col">Referencia</th>
            <th scope="col">Usuario</th>
            <th scope="col">Fecha</th>
          </tr>
        </thead>
        <tbody>
          {movements.map((movement) => {
            const config = MOVEMENT_CONFIG[movement.type];
            return (
              <tr key={movement.id}>
                <td>
                  <span className={styles.tag} style={{ background: config.background, color: config.color, borderColor: `${config.color}55` }}>
                    {config.label}
                  </span>
                </td>
                <td>
                  <div className={styles.name}>{movement.productName}</div>
                  <div className={`${styles.subtext} ${styles.mono}`}>{movement.productId}</div>
                </td>
                <td className={`${styles.mono} ${styles.muted}`}>
                  <div>{movement.presentationId}</div>
                  <div>{movement.batchId}</div>
                </td>
                <td className={styles.strong} style={{ color: config.color }}>{config.sign}{movement.quantity}</td>
                <td>{formatCurrency(movement.unitCost)}</td>
                <td>{movement.reference}</td>
                <td className={styles.mono}>{movement.userId || '—'}</td>
                <td className={`${styles.muted} ${styles.nowrap}`}>{formatDateTime(movement.occurredAt)}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
