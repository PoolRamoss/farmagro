import { useState } from 'react';
import FinancialSummary from '../../../shared/components/FinancialSummary';
import FormField from '../../../shared/components/FormField';
import Modal from '../../../shared/components/Modal';
import { TRANSACTION_STATUS } from '../../../shared/constants/transactionStatus';
import { useAsyncAction } from '../../../shared/hooks/useAsyncAction';
import type { Purchase, PurchaseRequest } from '../types/purchase.types';
import {
  toPurchaseUpdateRequest,
  validatePurchaseHeaderChanges,
  type PurchaseHeaderChangeErrors,
  type PurchaseHeaderChanges,
} from '../utils/purchaseDraft';
import formStyles from '../../../shared/styles/Form.module.css';
import pageStyles from '../../../shared/styles/AdminPage.module.css';

interface EditPurchaseModalProps {
  purchase: Purchase;
  onClose: () => void;
  /** Persists the change; must reject on failure so the dialog keeps the values. */
  onSave: (purchase: Purchase, request: PurchaseRequest) => Promise<void>;
}

/** Edits the header of a purchase and, while pending, confirms its reception (PAID). */
export default function EditPurchaseModal({ purchase, onClose, onSave }: EditPurchaseModalProps) {
  const [values, setValues] = useState<PurchaseHeaderChanges>({
    invoiceNumber: purchase.invoiceNumber,
    expectedDeliveryDate: purchase.expectedDeliveryDate?.slice(0, 10) ?? '',
    notes: purchase.notes ?? '',
    confirmReception: false,
  });
  const [errors, setErrors] = useState<PurchaseHeaderChangeErrors>({});
  const save = useAsyncAction();
  const isPending = purchase.status === TRANSACTION_STATUS.pending;

  const setField = <K extends keyof PurchaseHeaderChanges>(field: K, value: PurchaseHeaderChanges[K]) => {
    setValues((previous) => ({ ...previous, [field]: value }));
    setErrors((previous) => ({ ...previous, [field]: undefined }));
  };

  const handleSubmit = async () => {
    const validation = validatePurchaseHeaderChanges(purchase, values);
    setErrors(validation);
    if (Object.keys(validation).length > 0) return;
    const saved = await save.run(() => onSave(purchase, toPurchaseUpdateRequest(purchase, values)));
    if (saved) onClose();
  };

  return (
    <Modal
      title={`Editar compra ${purchase.invoiceNumber}`}
      subtitle={`Proveedor ${purchase.mongoIdSupplier} · ${isPending ? 'pendiente de recepción' : 'recibida y pagada'}`}
      onClose={onClose}
      closeDisabled={save.isPending}
      footer={
        <>
          <button type="button" className={pageStyles.btnSecondary} onClick={onClose} disabled={save.isPending}>
            Cancelar
          </button>
          <button type="submit" form="edit-purchase-form" className={pageStyles.btnSuccess} disabled={save.isPending}>
            {save.isPending ? 'Guardando...' : 'Guardar cambios'}
          </button>
        </>
      }
    >
      <form
        id="edit-purchase-form"
        className={formStyles.form}
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          void handleSubmit();
        }}
      >
        {save.error && <div className={formStyles.formError} role="alert">{save.error}</div>}

        <div className={formStyles.formRow}>
          <FormField label="N° de factura del proveedor" error={errors.invoiceNumber}>
            {(control) => (
              <input {...control} className={formStyles.input} value={values.invoiceNumber}
                onChange={(event) => setField('invoiceNumber', event.target.value)} />
            )}
          </FormField>
          <FormField label="Fecha de entrega prevista" error={errors.expectedDeliveryDate}>
            {(control) => (
              <input {...control} className={formStyles.input} type="date" value={values.expectedDeliveryDate}
                onChange={(event) => setField('expectedDeliveryDate', event.target.value)} />
            )}
          </FormField>
        </div>

        <FormField label="Notas" hint="Los productos y montos de una compra registrada no se pueden modificar.">
          {(control) => (
            <textarea {...control} className={`${formStyles.input} ${formStyles.textarea}`} rows={2} maxLength={300}
              value={values.notes} onChange={(event) => setField('notes', event.target.value)} />
          )}
        </FormField>

        {isPending && (
          <label className={formStyles.checkboxLabel}>
            <input type="checkbox" checked={values.confirmReception}
              onChange={(event) => setField('confirmReception', event.target.checked)} />
            {' '}Confirmar recepción de la mercadería (marca la compra como pagada)
          </label>
        )}

        <FinancialSummary subtotal={purchase.subtotal} igv={purchase.igv} total={purchase.total} />
      </form>
    </Modal>
  );
}
