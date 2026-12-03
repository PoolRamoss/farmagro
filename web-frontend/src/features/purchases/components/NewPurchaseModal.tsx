import FinancialSummary from '../../../shared/components/FinancialSummary';
import FormField from '../../../shared/components/FormField';
import Modal from '../../../shared/components/Modal';
import { todayBusinessDateKey } from '../../../shared/utils/date';
import { formatCurrency, formatDate } from '../../../shared/utils/format';
import { NEW_BATCH_CHOICE } from '../utils/purchaseDraft';
import { useNewPurchase } from '../hooks/useNewPurchase';
import type { PurchaseRequest } from '../types/purchase.types';
import formStyles from '../../../shared/styles/Form.module.css';
import pageStyles from '../../../shared/styles/AdminPage.module.css';
import detailStyles from '../../../shared/styles/RecordDetail.module.css';

interface NewPurchaseModalProps {
  userId: string;
  onClose: () => void;
  /** Persists the purchase; must reject on failure so the dialog keeps the draft. */
  onCreate: (request: PurchaseRequest) => Promise<void>;
}

/** New purchase dialog: renders the flow that `useNewPurchase` coordinates (catalog, draft and save). */
export default function NewPurchaseModal({ userId, onClose, onCreate }: NewPurchaseModalProps) {
  const { catalog, draft, isReady, isSaving, saveError, handleSubmit } = useNewPurchase({ userId, onCreate, onSaved: onClose });

  return (
    <Modal
      size="lg"
      title="Nueva compra"
      subtitle="Registra una nueva orden de compra a proveedor"
      onClose={onClose}
      closeDisabled={isSaving}
      footer={
        <>
          <button type="button" className={pageStyles.btnSecondary} onClick={onClose} disabled={isSaving}>
            Cancelar
          </button>
          <button type="submit" form="new-purchase-form" className={pageStyles.btnPrimary}
            disabled={isSaving || !isReady}>
            {isSaving ? 'Registrando...' : 'Registrar compra'}
          </button>
        </>
      }
    >
      {catalog.status === 'loading' && <p role="status">Cargando proveedores y productos...</p>}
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
          id="new-purchase-form"
          className={formStyles.form}
          noValidate
          onSubmit={handleSubmit}
        >
          {saveError && <div className={formStyles.formError} role="alert">{saveError}</div>}

          <div className={formStyles.divider}>Datos de la orden</div>
          <div className={formStyles.formRow}>
            <FormField label="N° comprobante" error={draft.errors.invoiceNumber} hint="Formato SERIE-NÚMERO">
              {(control) => (
                <input {...control} className={formStyles.input} placeholder="F001-000123" value={draft.header.invoiceNumber}
                  onChange={(event) => draft.updateHeader('invoiceNumber', event.target.value)} />
              )}
            </FormField>
            <FormField label="Proveedor" error={draft.errors.supplierId}>
              {(control) => (
                <select {...control} className={formStyles.input} value={draft.header.supplierId}
                  onChange={(event) => draft.updateHeader('supplierId', event.target.value)}>
                  <option value="">Seleccione proveedor...</option>
                  {catalog.data.suppliers.map((supplier) => (
                    <option key={supplier.id} value={supplier.id}>{supplier.id} · {supplier.businessName}</option>
                  ))}
                </select>
              )}
            </FormField>
          </div>
          <div className={formStyles.formRow}>
            <FormField label="Entrega esperada" error={draft.errors.expectedDeliveryDate}>
              {(control) => (
                <input {...control} className={formStyles.input} type="date" min={todayBusinessDateKey()}
                  value={draft.header.expectedDeliveryDate}
                  onChange={(event) => draft.updateHeader('expectedDeliveryDate', event.target.value)} />
              )}
            </FormField>
            <FormField label="Notas">
              {(control) => (
                <input {...control} className={formStyles.input} placeholder="Observaciones opcionales"
                  value={draft.header.notes} onChange={(event) => draft.updateHeader('notes', event.target.value)} />
              )}
            </FormField>
          </div>

          <div className={formStyles.divider}>Agregar producto</div>
          <div className={detailStyles.lineInputGrid}>
            <FormField label="Producto" error={draft.lineErrors.product}>
              {(control) => (
                <select {...control} className={formStyles.input} value={draft.selectedProduct?.id ?? ''}
                  onChange={(event) => draft.selectProduct(event.target.value)}>
                  {catalog.data.products.map((product) => (
                    <option key={product.id} value={product.id}>{product.name} ({product.id})</option>
                  ))}
                </select>
              )}
            </FormField>
            <FormField label="Lote de ingreso" hint="Lotes vigentes de la presentación, o un lote nuevo con sus fechas">
              {(control) => (
                <select {...control} className={formStyles.input} value={draft.batchChoice}
                  onChange={(event) => draft.updateLineInput('batchChoice', event.target.value)}>
                  {draft.receivableBatches.map((batch) => (
                    <option key={batch._id} value={batch._id}>
                      {batch.batch_number ?? batch._id}{batch.expiration_date ? ` · vence ${formatDate(batch.expiration_date)}` : ''}
                    </option>
                  ))}
                  <option value={NEW_BATCH_CHOICE}>Lote nuevo…</option>
                </select>
              )}
            </FormField>
            {draft.batchChoice === NEW_BATCH_CHOICE && (
              <>
                <FormField label="N° de lote" error={draft.lineErrors.batchNumber}>
                  {(control) => (
                    <input {...control} className={formStyles.input} maxLength={50}
                      value={draft.lineInput.batchNumber} onChange={(event) => draft.updateLineInput('batchNumber', event.target.value)} />
                  )}
                </FormField>
                <FormField label="Fabricación (opcional)" error={draft.lineErrors.manufactureDate}>
                  {(control) => (
                    <input {...control} className={formStyles.input} type="date" max={todayBusinessDateKey()}
                      value={draft.lineInput.manufactureDate} onChange={(event) => draft.updateLineInput('manufactureDate', event.target.value)} />
                  )}
                </FormField>
                <FormField label="Vencimiento" error={draft.lineErrors.expirationDate}>
                  {(control) => (
                    <input {...control} className={formStyles.input} type="date"
                      value={draft.lineInput.expirationDate} onChange={(event) => draft.updateLineInput('expirationDate', event.target.value)} />
                  )}
                </FormField>
              </>
            )}
            <FormField label="Cantidad" error={draft.lineErrors.quantity}>
              {(control) => (
                <input {...control} className={formStyles.input} type="number" inputMode="numeric" min={1} step={1}
                  value={draft.lineInput.quantity} onChange={(event) => draft.updateLineInput('quantity', event.target.value)} />
              )}
            </FormField>
            <FormField label="Costo unit. (S/)" error={draft.lineErrors.unitPrice}>
              {(control) => (
                <input {...control} className={formStyles.input} type="number" inputMode="decimal" min={0.01} step="0.01"
                  value={draft.lineInput.unitPrice} onChange={(event) => draft.updateLineInput('unitPrice', event.target.value)} />
              )}
            </FormField>
            <div aria-hidden="true" />
            <button type="button" className={pageStyles.btnPrimary} onClick={draft.addLine}>+ Agregar ítem</button>
          </div>

          <div className={detailStyles.detailTableScroll}>
            <table className={detailStyles.detailTable}>
              <thead>
                <tr>
                  <th scope="col">Producto</th>
                  <th scope="col">Lote</th>
                  <th scope="col">Cant.</th>
                  <th scope="col">Costo unit.</th>
                  <th scope="col">Subtotal</th>
                  <th scope="col"><span className="visually-hidden">Acciones</span></th>
                </tr>
              </thead>
              <tbody>
                {draft.lines.length === 0 ? (
                  <tr><td colSpan={6} className={pageStyles.muted}>Aún no agregas productos a la compra.</td></tr>
                ) : (
                  draft.lines.map((line) => (
                    <tr key={line.lineId}>
                      <td>{line.productName}</td>
                      <td>{line.batchLabel}</td>
                      <td>{line.quantity}</td>
                      <td>{formatCurrency(line.unitPrice)}</td>
                      <td className={pageStyles.strong}>{formatCurrency(line.subtotal)}</td>
                      <td>
                        <button type="button" className={`${pageStyles.btnIcon} ${pageStyles.btnIconDanger}`}
                          onClick={() => draft.removeLine(line.lineId)} aria-label={`Quitar ${line.productName}`}>
                          <span aria-hidden="true">✕</span>
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
          {draft.errors.lines && <span className={formStyles.errorText} role="alert">{draft.errors.lines}</span>}

          <FinancialSummary {...draft.totals} />
        </form>
      )}
    </Modal>
  );
}
