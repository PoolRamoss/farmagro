import { useState } from 'react';
import FinancialSummary from '../../../shared/components/FinancialSummary';
import FormField from '../../../shared/components/FormField';
import Modal from '../../../shared/components/Modal';
import { useAsyncAction } from '../../../shared/hooks/useAsyncAction';
import { onValidOption } from '../../../shared/utils/formEvents';
import {
  PAYMENT_METHOD,
  PAYMENT_METHODS,
  SALES_CHANNEL,
  SALES_CHANNELS,
  VOUCHER_LABELS,
  isPaymentMethod,
  isSalesChannel,
} from '../constants/saleOptions';
import type { Sale, SaleRequest } from '../types/sale.types';
import {
  toSaleUpdateRequest,
  validateSaleHeaderChanges,
  type SaleHeaderChangeErrors,
  type SaleHeaderChanges,
} from '../utils/saleDraft';
import formStyles from '../../../shared/styles/Form.module.css';
import pageStyles from '../../../shared/styles/AdminPage.module.css';

interface EditSaleModalProps {
  sale: Sale;
  onClose: () => void;
  /** Persists the change; must reject on failure so the dialog keeps the values. */
  onSave: (sale: Sale, request: SaleRequest) => Promise<void>;
}

/** Edits the header of a pending sale. Registered lines cannot change (backend rule). */
export default function EditSaleModal({ sale, onClose, onSave }: EditSaleModalProps) {
  const [values, setValues] = useState<SaleHeaderChanges>({
    paymentMethod: sale.paymentMethod ?? PAYMENT_METHOD.cash,
    salesChannel: sale.salesChannel ?? SALES_CHANNEL.store,
    notes: sale.notes ?? '',
  });
  const [errors, setErrors] = useState<SaleHeaderChangeErrors>({});
  const save = useAsyncAction();

  const setField = <K extends keyof SaleHeaderChanges>(field: K, value: SaleHeaderChanges[K]) => {
    setValues((previous) => ({ ...previous, [field]: value }));
    setErrors((previous) => ({ ...previous, [field]: undefined }));
  };

  const handleSubmit = async () => {
    const validation = validateSaleHeaderChanges(values);
    setErrors(validation);
    if (Object.keys(validation).length > 0) return;
    const saved = await save.run(() => onSave(sale, toSaleUpdateRequest(sale, values)));
    if (saved) onClose();
  };

  return (
    <Modal
      title={`Editar venta ${sale.invoiceNumber}`}
      subtitle={`${sale.voucherType ? VOUCHER_LABELS[sale.voucherType] : 'Comprobante'} pendiente de pago · cliente ${sale.mongoIdCustomer}`}
      onClose={onClose}
      closeDisabled={save.isPending}
      footer={
        <>
          <button type="button" className={pageStyles.btnSecondary} onClick={onClose} disabled={save.isPending}>
            Cancelar
          </button>
          <button type="submit" form="edit-sale-form" className={pageStyles.btnSuccess} disabled={save.isPending}>
            {save.isPending ? 'Guardando...' : 'Guardar cambios'}
          </button>
        </>
      }
    >
      <form
        id="edit-sale-form"
        className={formStyles.form}
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          void handleSubmit();
        }}
      >
        {save.error && <div className={formStyles.formError} role="alert">{save.error}</div>}

        <div className={formStyles.formRow}>
          <FormField label="Método de pago">
            {(control) => (
              <select {...control} className={formStyles.input} value={values.paymentMethod}
                onChange={onValidOption(isPaymentMethod, (method) => setField('paymentMethod', method))}>
                {PAYMENT_METHODS.map((method) => (
                  <option key={method.value} value={method.value}>{method.label}</option>
                ))}
              </select>
            )}
          </FormField>
          <FormField label="Canal de venta">
            {(control) => (
              <select {...control} className={formStyles.input} value={values.salesChannel}
                onChange={onValidOption(isSalesChannel, (channel) => setField('salesChannel', channel))}>
                {SALES_CHANNELS.map((channel) => (
                  <option key={channel.value} value={channel.value}>{channel.icon} {channel.label}</option>
                ))}
              </select>
            )}
          </FormField>
        </div>

        <FormField label="Notas / observaciones" error={errors.notes}
          hint="Los productos y montos de una venta registrada no se pueden modificar; para cambiarlos, anúlala y registra otra.">
          {(control) => (
            <textarea {...control} className={`${formStyles.input} ${formStyles.textarea}`} rows={3} value={values.notes}
              onChange={(event) => setField('notes', event.target.value)} />
          )}
        </FormField>

        <FinancialSummary subtotal={sale.subtotal} discount={sale.discount} igv={sale.igv} total={sale.total} />
      </form>
    </Modal>
  );
}
