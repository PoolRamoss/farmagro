import StatusBadge from '../../../shared/components/StatusBadge';
import { formatDateTime } from '../../../shared/utils/format';
import {
  canCancelDelivery,
  DELIVERY_STATUS_CONFIG,
  DELIVERY_TYPE_CONFIG,
  NEXT_DELIVERY_STATUS,
} from '../constants/deliveryOptions';
import { DELIVERY_STATUS, type Delivery, type DeliveryStatus } from '../types/delivery.types';
import styles from '../../../shared/styles/AdminPage.module.css';

interface DeliveriesTableProps {
  deliveries: Delivery[];
  onView: (delivery: Delivery) => void;
  onEdit: (delivery: Delivery) => void;
  onAdvance: (delivery: Delivery, status: DeliveryStatus) => void;
  onCancel: (delivery: Delivery) => void;
}

export default function DeliveriesTable({ deliveries, onView, onEdit, onAdvance, onCancel }: DeliveriesTableProps) {
  return (
    <div className={styles.tableScroll}>
      <table className={styles.table}>
        <thead>
          <tr>
            <th scope="col">#</th>
            <th scope="col">Tipo</th>
            <th scope="col">Referencia / dirección</th>
            <th scope="col">Venta</th>
            <th scope="col">Programado</th>
            <th scope="col">Entregado</th>
            <th scope="col">Estado</th>
            <th scope="col">Acciones</th>
          </tr>
        </thead>
        <tbody>
          {deliveries.map((delivery) => {
            const type = DELIVERY_TYPE_CONFIG[delivery.deliveryType];
            const nextStatus = NEXT_DELIVERY_STATUS[delivery.status];
            return (
              <tr key={delivery.idDelivery} className={delivery.status === DELIVERY_STATUS.cancelled ? styles.inactive : ''}>
                <td className={`${styles.mono} ${styles.muted}`}>#{delivery.idDelivery}</td>
                <td className={styles.nowrap}><span aria-hidden="true">{type.icon}</span> {type.label}</td>
                <td>
                  <div className={styles.strong}>{delivery.reference}</div>
                  <div className={styles.muted}>{delivery.deliveryAddress ?? '—'}</div>
                </td>
                <td className={`${styles.mono} ${styles.strong}`}>#{delivery.saleId ?? '—'}</td>
                <td className={`${styles.muted} ${styles.nowrap}`}>{formatDateTime(delivery.scheduledDate)}</td>
                <td className={`${styles.muted} ${styles.nowrap}`}>{formatDateTime(delivery.actualDate)}</td>
                <td><StatusBadge appearance={DELIVERY_STATUS_CONFIG[delivery.status]} /></td>
                <td>
                  <div className={styles.actions}>
                    <button type="button" className={styles.btnIcon} onClick={() => onView(delivery)}
                      aria-label={`Ver detalle de la entrega ${delivery.reference}`} title="Ver detalle">
                      <span aria-hidden="true">👁️</span>
                    </button>
                    {canCancelDelivery(delivery.status) && (
                      <button type="button" className={styles.btnIcon} onClick={() => onEdit(delivery)}
                        aria-label={`Editar la entrega ${delivery.reference}`} title="Editar">
                        <span aria-hidden="true">✏️</span>
                      </button>
                    )}
                    {nextStatus && (
                      <button type="button" className={`${styles.btnIcon} ${styles.btnIconRestore}`}
                        onClick={() => onAdvance(delivery, nextStatus)}
                        aria-label={`Marcar ${DELIVERY_STATUS_CONFIG[nextStatus].label.toLowerCase()} la entrega ${delivery.reference}`}
                        title={`Marcar ${DELIVERY_STATUS_CONFIG[nextStatus].label.toLowerCase()}`}>
                        <span aria-hidden="true">{nextStatus === DELIVERY_STATUS.onTheWay ? '🚚' : '✅'}</span>
                      </button>
                    )}
                    {canCancelDelivery(delivery.status) && (
                      <button type="button" className={`${styles.btnIcon} ${styles.btnIconDanger}`} onClick={() => onCancel(delivery)}
                        aria-label={`Anular la entrega ${delivery.reference}`} title="Anular">
                        <span aria-hidden="true">🚫</span>
                      </button>
                    )}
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
