import FinancialSummary from '../../../shared/components/FinancialSummary';
import FormField from '../../../shared/components/FormField';
import Modal from '../../../shared/components/Modal';
import { DOCUMENT_TYPE } from '../../../shared/constants/documents';
import { TRANSACTION_STATUS } from '../../../shared/constants/transactionStatus';
import { onValidOption } from '../../../shared/utils/formEvents';
import { COUNTER_CHANNELS, PAYMENT_METHODS, VOUCHER_LABELS, isPaymentMethod, isSalesChannel } from '../constants/saleOptions';
import { useNewSale } from '../hooks/useNewSale';
import type { SaleRequest } from '../types/sale.types';
import SaleLinePicker from './SaleLinePicker';
import SaleLinesTable from './SaleLinesTable';
import formStyles from '../../../shared/styles/Form.module.css';
import pageStyles from '../../../shared/styles/AdminPage.module.css';

interface NewSaleModalProps {
  sellerId: string;
  onClose: () => void;
  /** Persists the sale; must reject on failure so the dialog keeps the draft. */
  onCreate: (request: SaleRequest) => Promise<void>;
}

/** Point-of-sale dialog: renders the counter-sale flow that `useNewSale` coordinates. */
export default function NewSaleModal({ sellerId, onClose, onCreate }: NewSaleModalProps) {
  const { catalog, draft, isReady, isSaving, saveError, handleSubmit } = useNewSale({ sellerId, onCreate, onSaved: onClose });

  return (
    <Modal
      size="lg"
      title="Nueva venta (mostrador / canal presencial)"
      subtitle="Registra una venta directa para clientes en tienda, WhatsApp o teléfono"
      onClose={onClose}
      closeDisabled={isSaving}
      footer={
        <>
          <button type="button" className={pageStyles.btnSecondary} onClick={onClose} disabled={isSaving}>
            Cancelar
          </button>
          <button type="submit" form="new-sale-form" className={pageStyles.btnSuccess}
            disabled={isSaving || !isReady}>
            {isSaving ? 'Registrando...' : draft.paidNow ? 'Emitir y cobrar venta' : 'Registrar venta pendiente'}
          </button>
        </>
      }
    >
      {catalog.status === 'loading' && <p role="status">Cargando catálogo y clientes...</p>}
      {catalog.status === 'error' && (
        <div className={formStyles.formError} role="alert">
          {catalog.error}{' '}
          <button type="button" className={`${pageStyles.btnSecondary} ${pageStyles.btnSmall}`} onClick={catalog.reload}>
            Reintentar
          </button>
        </div>
      )}

      {isReady && (
        <form
          id="new-sale-form"
          className={formStyles.form}
          noValidate
          onSubmit={handleSubmit}
        >
          {saveError && <div className={formStyles.formError} role="alert">{saveError}</div>}

          <div className={formStyles.formRow}>
            <FormField
              label="Cliente comprador"
              error={draft.draftErrors.customer}
              hint={<>Comprobante: <strong>{VOUCHER_LABELS[draft.voucherType]}</strong></>}
            >
              {(control) => (
                <select {...control} className={formStyles.input} value={draft.selectedCustomer?.id ?? ''}
                  onChange={(event) => draft.selectCustomer(event.target.value)}>
                  {catalog.data.customers.length === 0 && <option value="">No hay clientes activos</option>}
                  {catalog.data.customers.map((customer) => (
                    <option key={customer.id} value={customer.id}>
                      {customer.firstNames} {customer.documentType === DOCUMENT_TYPE.ruc ? '' : customer.lastNames} ({customer.documentType}: {customer.documentNumber})
                    </option>
                  ))}
                </select>
              )}
            </FormField>
            <FormField label="Canal de venta">
              {(control) => (
                <select {...control} className={formStyles.input} value={draft.channel}
                  onChange={onValidOption(isSalesChannel, draft.setChannel)}>
                  {COUNTER_CHANNELS.map((channel) => (
                    <option key={channel.value} value={channel.value}>{channel.icon} {channel.label}</option>
                  ))}
                </select>
              )}
            </FormField>
          </div>

          <div className={formStyles.formRow}>
            <FormField label="Método de pago">
              {(control) => (
                <select {...control} className={formStyles.input} value={draft.paymentMethod}
                  onChange={onValidOption(isPaymentMethod, draft.setPaymentMethod)}>
                  {PAYMENT_METHODS.map((method) => (
                    <option key={method.value} value={method.value}>{method.label}</option>
                  ))}
                </select>
              )}
            </FormField>
            <FormField label="Estado del pago" hint="Una venta pendiente de pago todavía puede editarse.">
              {(control) => (
                <select {...control} className={formStyles.input} value={draft.paidNow ? TRANSACTION_STATUS.paid : TRANSACTION_STATUS.pending}
                  onChange={(event) => draft.setPaidNow(event.target.value === TRANSACTION_STATUS.paid)}>
                  <option value={TRANSACTION_STATUS.paid}>Cobrada ahora</option>
                  <option value={TRANSACTION_STATUS.pending}>Pendiente de pago</option>
                </select>
              )}
            </FormField>
          </div>

          <div className={formStyles.formRow}>
            <FormField label="Notas / observaciones">
              {(control) => (
                <input {...control} className={formStyles.input} value={draft.notes}
                  placeholder="Ej: Pago contra entrega en mostrador"
                  onChange={(event) => draft.setNotes(event.target.value)} />
              )}
            </FormField>
          </div>

          <div className={formStyles.divider}>Agregar productos al pedido</div>
          <SaleLinePicker
            products={catalog.data.products}
            selectedProduct={draft.selectedProduct}
            unitPrice={draft.selectedUnitPrice}
            input={draft.lineInput}
            errors={draft.lineErrors}
            onSelectProduct={draft.selectProduct}
            onChange={draft.updateLineInput}
            onAdd={draft.addLine}
          />

          <SaleLinesTable lines={draft.lines} onRemove={draft.removeLine} />
          {draft.draftErrors.lines && <span className={formStyles.errorText} role="alert">{draft.draftErrors.lines}</span>}

          <FinancialSummary {...draft.totals} totalLabel="Total a cobrar" />
        </form>
      )}
    </Modal>
  );
}
