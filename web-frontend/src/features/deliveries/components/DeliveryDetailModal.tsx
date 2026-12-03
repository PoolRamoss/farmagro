import Modal from '../../../shared/components/Modal';
import { formatDateTime } from '../../../shared/utils/format';
import {
  canCancelDelivery,
  DELIVERY_STATUS_CONFIG,
  DELIVERY_TYPE_CONFIG,
  NEXT_DELIVERY_STATUS,
} from '../constants/deliveryOptions';
import { DELIVERY_STATUS, type Delivery, type DeliveryStatus } from '../types/delivery.types';
import pageStyles from '../../../shared/styles/AdminPage.module.css';
import detailStyles from '../../../shared/styles/RecordDetail.module.css';

interface DeliveryDetailModalProps {
  delivery: Delivery;
  onClose: () => void;
  onAdvance: (delivery: Delivery, status: DeliveryStatus) => void;
  onCancel: (delivery: Delivery) => void;
  onRestore: (delivery: Delivery) => void;
}

export default function DeliveryDetailModal({ delivery, onClose, onAdvance, onCancel, onRestore }: DeliveryDetailModalProps) {
  const status = DELIVERY_STATUS_CONFIG[delivery.status];
  const type = DELIVERY_TYPE_CONFIG[delivery.deliveryType];
  const nextStatus = NEXT_DELIVERY_STATUS[delivery.status];

  const runAndClose = (action: () => void) => () => {
    action();
    onClose();
  };

  return (
    <Modal
      title={`${type.icon} Entrega #${delivery.idDelivery} · ${delivery.reference}`}
      subtitle={`Venta #${delivery.saleId ?? '—'} · ${formatDateTime(delivery.scheduledDate)}`}
      onClose={onClose}
      footer={
        <>
          <button type="button" className={pageStyles.btnSecondary} onClick={onClose}>Cerrar</button>
          {canCancelDelivery(delivery.status) && (
            <button type="button" className={pageStyles.btnDanger} onClick={runAndClose(() => onCancel(delivery))}>Anular</button>
          )}
          {nextStatus && (
            <button type="button" className={pageStyles.btnPrimary} onClick={runAndClose(() => onAdvance(delivery, nextStatus))}>
              Marcar {DELIVERY_STATUS_CONFIG[nextStatus].label.toLowerCase()}
            </button>
          )}
          {delivery.status === DELIVERY_STATUS.cancelled && (
            <button type="button" className={pageStyles.btnSuccess} onClick={runAndClose(() => onRestore(delivery))}>Restaurar</button>
          )}
        </>
      }
    >
      <div className={detailStyles.infoGrid}>
        <div className={detailStyles.infoItem}>
          <span className={detailStyles.infoLabel}>Tipo</span>
          <span className={detailStyles.infoValue}>{type.icon} {type.label}</span>
        </div>
        <div className={detailStyles.infoItem}>
          <span className={detailStyles.infoLabel}>Estado actual</span>
          <span className={detailStyles.infoValue} style={{ color: status.color }}>{status.label}</span>
        </div>
        <div className={detailStyles.infoItem}>
          <span className={detailStyles.infoLabel}>Fecha programada</span>
          <span className={detailStyles.infoValue}>{formatDateTime(delivery.scheduledDate)}</span>
        </div>
        <div className={detailStyles.infoItem}>
          <span className={detailStyles.infoLabel}>Fecha real</span>
          <span className={detailStyles.infoValue}>{formatDateTime(delivery.actualDate)}</span>
        </div>
        <div className={`${detailStyles.infoItem} ${detailStyles.infoItemWide}`}>
          <span className={detailStyles.infoLabel}>Dirección de entrega</span>
          <span className={`${detailStyles.infoValue} ${detailStyles.infoValuePlain}`}>{delivery.deliveryAddress ?? '—'}</span>
        </div>
      </div>
      {delivery.notes && (
        <div className={detailStyles.notes}><span className={detailStyles.infoLabel}>Notas:</span> {delivery.notes}</div>
      )}
    </Modal>
  );
}
