import FinancialSummary from '../../../shared/components/FinancialSummary';
import Modal from '../../../shared/components/Modal';
import { formatCurrency, formatDate } from '../../../shared/utils/format';
import type { Purchase } from '../types/purchase.types';
import pageStyles from '../../../shared/styles/AdminPage.module.css';
import detailStyles from '../../../shared/styles/RecordDetail.module.css';

interface PurchaseDetailModalProps {
  purchase: Purchase;
  supplierName: string;
  onClose: () => void;
}

export default function PurchaseDetailModal({ purchase, supplierName, onClose }: PurchaseDetailModalProps) {
  return (
    <Modal
      size="md"
      title={`Compra #${purchase.idPurchase} · ${purchase.invoiceNumber}`}
      subtitle={`Proveedor: ${supplierName} · ${formatDate(purchase.purchaseDate)}`}
      onClose={onClose}
      footer={<button type="button" className={pageStyles.btnSecondary} onClick={onClose}>Cerrar</button>}
    >
      <div className={detailStyles.infoGrid}>
        <div className={detailStyles.infoItem}>
          <span className={detailStyles.infoLabel}>Proveedor</span>
          <span className={detailStyles.infoValue}>{supplierName}</span>
        </div>
        <div className={detailStyles.infoItem}>
          <span className={detailStyles.infoLabel}>Registrado por</span>
          <span className={detailStyles.infoValue}>{purchase.mongoIdUser || '—'}</span>
        </div>
        <div className={detailStyles.infoItem}>
          <span className={detailStyles.infoLabel}>Fecha de compra</span>
          <span className={detailStyles.infoValue}>{formatDate(purchase.purchaseDate)}</span>
        </div>
        <div className={detailStyles.infoItem}>
          <span className={detailStyles.infoLabel}>Entrega esperada</span>
          <span className={detailStyles.infoValue}>{formatDate(purchase.expectedDeliveryDate)}</span>
        </div>
      </div>

      {purchase.notes && (
        <div className={detailStyles.notes}><span className={detailStyles.infoLabel}>Notas:</span> {purchase.notes}</div>
      )}

      <h3 className={detailStyles.infoLabel}>Productos comprados</h3>
      {purchase.details.length === 0 ? (
        <p className={pageStyles.muted}>Esta compra no tiene detalle registrado.</p>
      ) : (
        <div className={detailStyles.detailTableScroll}>
          <table className={detailStyles.detailTable}>
            <thead>
              <tr>
                <th scope="col">Producto</th>
                <th scope="col">Presentación</th>
                <th scope="col">Lote</th>
                <th scope="col">Cant.</th>
                <th scope="col">Costo unit.</th>
                <th scope="col">Subtotal</th>
              </tr>
            </thead>
            <tbody>
              {purchase.details.map((detail) => (
                <tr key={detail.idPurchaseDetails ?? `${detail.mongoIdProduct}-${detail.mongoIdPresentation}-${detail.mongoIdBatch}`}>
                  <td className={pageStyles.mono}>{detail.mongoIdProduct}</td>
                  <td className={pageStyles.mono}>{detail.mongoIdPresentation}</td>
                  <td className={pageStyles.mono}>{detail.mongoIdBatch}</td>
                  <td>{detail.quantity}</td>
                  <td>{formatCurrency(detail.unitPrice)}</td>
                  <td className={pageStyles.strong}>{formatCurrency(detail.subtotal)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <FinancialSummary subtotal={purchase.subtotal} igv={purchase.igv} total={purchase.total} />
    </Modal>
  );
}
