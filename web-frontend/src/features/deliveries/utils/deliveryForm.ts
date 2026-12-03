import { DELIVERY_STATUS, DELIVERY_TYPE, type Delivery, type DeliveryRequest, type DeliveryType } from '../types/delivery.types';

export const REFERENCE_MAX_LENGTH = 150;
export const ADDRESS_MAX_LENGTH = 400;
export const NOTES_MAX_LENGTH = 250;

/** Values of the schedule/edit delivery form (`scheduledDate` uses the `datetime-local` format). */
export interface DeliveryFormValues {
  saleId: string;
  deliveryType: DeliveryType;
  reference: string;
  deliveryAddress: string;
  ubigeoId: string;
  scheduledDate: string;
  notes: string;
}

export type DeliveryFormErrors = Partial<Record<keyof DeliveryFormValues, string>>;

/** Initial values: the stored delivery when editing, or an empty form (optionally tied to a sale). */
export function toDeliveryFormValues(delivery: Delivery | null, saleId?: number): DeliveryFormValues {
  return {
    saleId: String(delivery?.saleId ?? saleId ?? ''),
    deliveryType: delivery?.deliveryType ?? DELIVERY_TYPE.homeDelivery,
    reference: delivery?.reference ?? '',
    deliveryAddress: delivery?.deliveryAddress ?? '',
    ubigeoId: delivery?.ubigeoId ? String(delivery.ubigeoId) : '',
    scheduledDate: delivery?.scheduledDate?.slice(0, 16) ?? '',
    notes: delivery?.notes ?? '',
  };
}

export function validateDeliveryForm(values: DeliveryFormValues): DeliveryFormErrors {
  const errors: DeliveryFormErrors = {};
  if (!values.saleId) errors.saleId = 'Selecciona la venta que se va a entregar.';
  const reference = values.reference.trim();
  if (!reference) errors.reference = 'Ingresa una referencia (ej. ciudad, fundo o tienda).';
  else if (reference.length > REFERENCE_MAX_LENGTH) errors.reference = `Máximo ${REFERENCE_MAX_LENGTH} caracteres.`;
  if (values.deliveryAddress.trim().length > ADDRESS_MAX_LENGTH) errors.deliveryAddress = `Máximo ${ADDRESS_MAX_LENGTH} caracteres.`;
  if (!values.ubigeoId) errors.ubigeoId = 'Selecciona el distrito de entrega.';
  if (!values.scheduledDate) errors.scheduledDate = 'Indica la fecha y hora programadas.';
  if (values.notes.trim().length > NOTES_MAX_LENGTH) errors.notes = `Máximo ${NOTES_MAX_LENGTH} caracteres.`;
  return errors;
}

/**
 * Builds the payload. A new delivery starts PENDING; an edit keeps the stored status and actual
 * date, which only change through the status actions (advance, cancel, restore).
 */
export function toDeliveryRequest(values: DeliveryFormValues, delivery: Delivery | null): DeliveryRequest {
  return {
    deliveryType: values.deliveryType,
    reference: values.reference.trim(),
    deliveryAddress: values.deliveryAddress.trim() || undefined,
    ubigeoId: Number(values.ubigeoId),
    scheduledDate: values.scheduledDate.length === 16 ? `${values.scheduledDate}:00` : values.scheduledDate,
    actualDate: delivery?.actualDate,
    status: delivery?.status ?? DELIVERY_STATUS.pending,
    notes: values.notes.trim() || undefined,
    saleId: Number(values.saleId),
  };
}
