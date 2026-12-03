import FinancialSummary from '../../../shared/components/FinancialSummary';
import Modal from '../../../shared/components/Modal';
import { TRANSACTION_STATUS } from '../../../shared/constants/transactionStatus';
import { formatCurrency, formatDateTime } from '../../../shared/utils/format';
import { getChannelLabel, getPaymentMethodLabel, VOUCHER_LABELS } from '../constants/saleOptions';
import type { Sale } from '../types/sale.types';
import pageStyles from '../../../shared/styles/AdminPage.module.css';
import detailStyles from '../../../shared/styles/RecordDetail.module.css';

interface SaleDetailModalProps {
  sale: Sale;
  onClose: () => void;
  onCancel: (sale: Sale) => void;
  onRestore: (sale: Sale) => void;
  onPay: (sale: Sale) => void;
  /** Opens the delivery scheduling dialog for this sale. */
  onScheduleDelivery: (sale: Sale) => void;
}

export default function SaleDetailModal({ sale, onClose, onCancel, onRestore, onPay, onScheduleDelivery }: SaleDetailModalProps) {
  const runAndClose = (action: (sale: Sale) => void) => () => {
    action(sale);
    onClose();
  };

  return (
    <Modal
      size="md"
      title={`Venta #${sale.idSale} · ${sale.invoiceNumber}`}
      subtitle={`${formatDateTime(sale.saleDate)} · ${getChannelLabel(sale.salesChannel)}`}
      onClose={onClose}
      footer={
        <>
          <button type="button" className={pageStyles.btnSecondary} onClick={onClose}>Cerrar</button>
          {sale.status !== TRANSACTION_STATUS.cancelled && (
            <button type="button" className={pageStyles.btnSecondary} onClick={runAndClose(onScheduleDelivery)}>
              Programar entrega
            </button>
          )}
          {sale.status === TRANSACTION_STATUS.pending && (
            <>
              <button type="button" className={pageStyles.btnDanger} onClick={runAndClose(onCancel)}>Anular</button>
              <button type="button" className={pageStyles.btnPrimary} onClick={runAndClose(onPay)}>Marcar como pagado</button>
            </>
          )}
          {sale.status === TRANSACTION_STATUS.cancelled && (
            <button type="button" className={pageStyles.btnSuccess} onClick={runAndClose(onRestore)}>Restaurar</button>
          )}
        </>
      }
    >
      <div className={detailStyles.infoGrid}>
        <div className={detailStyles.infoItem}>
          <span className={detailStyles.infoLabel}>Cliente ID</span>
          <span className={detailStyles.infoValue}>{sale.mongoIdCustomer || '—'}</span>
        </div>
        <div className={detailStyles.infoItem}>
          <span className={detailStyles.infoLabel}>Vendedor ID</span>
          <span className={detailStyles.infoValue}>{sale.mongoIdUser || '—'}</span>
        </div>
        <div className={detailStyles.infoItem}>
          <span className={detailStyles.infoLabel}>Comprobante</span>
          <span className={detailStyles.infoValue}>{sale.voucherType ? VOUCHER_LABELS[sale.voucherType] : '—'}</span>
        </div>
        <div className={detailStyles.infoItem}>
          <span className={detailStyles.infoLabel}>Método de pago</span>
          <span className={detailStyles.infoValue}>{getPaymentMethodLabel(sale.paymentMethod)}</span>
        </div>
      </div>

      {sale.notes && (
        <div className={detailStyles.notes}><span className={detailStyles.infoLabel}>Notas:</span> {sale.notes}</div>
      )}

      <h3 className={detailStyles.infoLabel}>Detalle de productos</h3>
      {sale.details.length === 0 ? (
        <p className={pageStyles.muted}>Esta venta no tiene detalle registrado.</p>
      ) : (
        <div className={detailStyles.detailTableScroll}>
          <table className={detailStyles.detailTable}>
            <thead>
              <tr>
                <th scope="col">Producto</th>
                <th scope="col">Cant.</th>
                <th scope="col">P. unit.</th>
                <th scope="col">Desc.</th>
                <th scope="col">Subtotal</th>
              </tr>
            </thead>
            <tbody>
              {sale.details.map((detail) => (
                <tr key={detail.idSaleDetail ?? `${detail.mongoIdProduct}-${detail.mongoIdPresentation}-${detail.mongoIdBatch}`}>
                  <td className={pageStyles.mono}>{detail.mongoIdProduct}</td>
                  <td>{detail.quantity}</td>
                  <td>{formatCurrency(detail.unitPrice)}</td>
                  <td>{formatCurrency(detail.itemDiscount)}</td>
                  <td className={pageStyles.strong}>{formatCurrency(detail.subtotal)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <FinancialSummary subtotal={sale.subtotal} discount={sale.discount} igv={sale.igv} total={sale.total} />
    </Modal>
  );
}
