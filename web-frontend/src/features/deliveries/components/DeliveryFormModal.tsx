import { useState } from 'react';
import FormField from '../../../shared/components/FormField';
import Modal from '../../../shared/components/Modal';
import { useAsyncAction } from '../../../shared/hooks/useAsyncAction';
import { onValidOption } from '../../../shared/utils/formEvents';
import { formatCurrency } from '../../../shared/utils/format';
import { formatLocation, useGeographicLocations } from '../../locations/hooks/useGeographicLocations';
import { DELIVERY_TYPE_CONFIG } from '../constants/deliveryOptions';
import { useDeliverableSales } from '../hooks/useDeliverableSales';
import { DELIVERY_TYPES, isDeliveryType, type Delivery, type DeliveryRequest } from '../types/delivery.types';
import {
  ADDRESS_MAX_LENGTH,
  NOTES_MAX_LENGTH,
  REFERENCE_MAX_LENGTH,
  toDeliveryFormValues,
  toDeliveryRequest,
  validateDeliveryForm,
  type DeliveryFormErrors,
  type DeliveryFormValues,
} from '../utils/deliveryForm';
import formStyles from '../../../shared/styles/Form.module.css';
import pageStyles from '../../../shared/styles/AdminPage.module.css';

interface DeliveryFormModalProps {
  /** Delivery being edited, or null to schedule a new one. */
  delivery: Delivery | null;
  /** When scheduling from a sale, that sale is fixed and the sale list is not loaded. */
  saleId?: number;
  onClose: () => void;
  /** Persists the delivery; must reject on failure so the dialog keeps the values. */
  onSave: (request: DeliveryRequest) => Promise<void>;
}

/** Schedules a delivery for a sale or edits the logistics data of an existing one. */
export default function DeliveryFormModal({ delivery, saleId, onClose, onSave }: DeliveryFormModalProps) {
  const isEdit = delivery !== null;
  const saleFixed = isEdit || saleId !== undefined;
  const sales = useDeliverableSales(!saleFixed);
  const { locations, loadError: locationsError } = useGeographicLocations();
  const [values, setValues] = useState<DeliveryFormValues>(() => toDeliveryFormValues(delivery, saleId));
  const [errors, setErrors] = useState<DeliveryFormErrors>({});
  const save = useAsyncAction();

  const setField = <K extends keyof DeliveryFormValues>(field: K, value: DeliveryFormValues[K]) => {
    setValues((previous) => ({ ...previous, [field]: value }));
    setErrors((previous) => ({ ...previous, [field]: undefined }));
  };

  const handleSubmit = async () => {
    const validation = validateDeliveryForm(values);
    setErrors(validation);
    if (Object.keys(validation).length > 0) return;
    const saved = await save.run(() => onSave(toDeliveryRequest(values, delivery)));
    if (saved) onClose();
  };

  const submitLabel = isEdit ? 'Guardar cambios' : 'Programar entrega';

  return (
    <Modal
      title={isEdit ? `Editar entrega #${delivery.idDelivery}` : 'Programar entrega'}
      subtitle={saleFixed ? `Venta #${values.saleId}` : 'Elige la venta y los datos de despacho'}
      onClose={onClose}
      closeDisabled={save.isPending}
      footer={
        <>
          <button type="button" className={pageStyles.btnSecondary} onClick={onClose} disabled={save.isPending}>
            Cancelar
          </button>
          <button type="submit" form="delivery-form" className={pageStyles.btnSuccess} disabled={save.isPending}>
            {save.isPending ? 'Guardando...' : submitLabel}
          </button>
        </>
      }
    >
      <form
        id="delivery-form"
        className={formStyles.form}
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          void handleSubmit();
        }}
      >
        {save.error && <div className={formStyles.formError} role="alert">{save.error}</div>}

        {!saleFixed && (
          <FormField label="Venta" error={errors.saleId ?? (sales.status === 'error' ? sales.error ?? undefined : undefined)}>
            {(control) => (
              <select {...control} className={formStyles.input} value={values.saleId}
                disabled={sales.status === 'loading'}
                onChange={(event) => setField('saleId', event.target.value)}>
                <option value="">{sales.status === 'loading' ? 'Cargando ventas...' : 'Seleccione...'}</option>
                {sales.data.map((sale) => (
                  <option key={sale.idSale} value={sale.idSale}>
                    #{sale.idSale} · {sale.invoiceNumber} · {sale.mongoIdCustomer} · {formatCurrency(sale.total)}
                  </option>
                ))}
              </select>
            )}
          </FormField>
        )}

        <div className={formStyles.formRow}>
          <FormField label="Tipo de entrega">
            {(control) => (
              <select {...control} className={formStyles.input} value={values.deliveryType}
                onChange={onValidOption(isDeliveryType, (deliveryType) => setField('deliveryType', deliveryType))}>
                {DELIVERY_TYPES.map((type) => (
                  <option key={type} value={type}>{DELIVERY_TYPE_CONFIG[type].icon} {DELIVERY_TYPE_CONFIG[type].label}</option>
                ))}
              </select>
            )}
          </FormField>
          <FormField label="Fecha y hora programadas" error={errors.scheduledDate}>
            {(control) => (
              <input {...control} className={formStyles.input} type="datetime-local" value={values.scheduledDate}
                onChange={(event) => setField('scheduledDate', event.target.value)} />
            )}
          </FormField>
        </div>

        <div className={formStyles.formRow}>
          <FormField label="Referencia" error={errors.reference}>
            {(control) => (
              <input {...control} className={formStyles.input} value={values.reference} maxLength={REFERENCE_MAX_LENGTH}
                placeholder="Ej: Fundo Los Laureles" onChange={(event) => setField('reference', event.target.value)} />
            )}
          </FormField>
          <FormField label="Distrito" error={errors.ubigeoId ?? locationsError ?? undefined}>
            {(control) => (
              <select {...control} className={formStyles.input} value={values.ubigeoId}
                onChange={(event) => setField('ubigeoId', event.target.value)}>
                <option value="">Seleccione...</option>
                {locations.map((location) => (
                  <option key={location.ubigeoId} value={location.ubigeoId}>{formatLocation(location)}</option>
                ))}
              </select>
            )}
          </FormField>
        </div>

        <FormField label="Dirección (opcional)" error={errors.deliveryAddress}>
          {(control) => (
            <input {...control} className={formStyles.input} value={values.deliveryAddress} maxLength={ADDRESS_MAX_LENGTH}
              placeholder="Calle, número o referencia del lugar"
              onChange={(event) => setField('deliveryAddress', event.target.value)} />
          )}
        </FormField>

        <FormField label="Notas (opcional)" error={errors.notes}>
          {(control) => (
            <textarea {...control} className={`${formStyles.input} ${formStyles.textarea}`} rows={2}
              maxLength={NOTES_MAX_LENGTH} value={values.notes}
              onChange={(event) => setField('notes', event.target.value)} />
          )}
        </FormField>
      </form>
    </Modal>
  );
}
