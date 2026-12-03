import { EMAIL_PATTERN, PHONE_PATTERN } from '../../../shared/constants/documents';
import { STORE_CONTACT } from '../constants/storeContact';

/** Mailbox that receives the requests sent from the contact form. */
export const CONTACT_EMAIL = STORE_CONTACT.email;
export const MIN_MESSAGE_LENGTH = 10;

export const CONTACT_TOPICS = [
  { value: 'agrochemicals', label: 'Insumos agroquímicos (herbicidas / fertilizantes)' },
  { value: 'protective-gear', label: 'Indumentaria y EPP agrícola' },
  { value: 'equipment', label: 'Accesorios y mochilas pulverizadoras' },
  { value: 'wholesale-quote', label: 'Cotización mayorista / empresa' },
  { value: 'technical-advice', label: 'Asesoría técnica agronómica' },
] as const;

export interface ContactValues {
  fullName: string;
  phone: string;
  email: string;
  topic: string;
  message: string;
}

export type ContactErrors = Partial<Record<keyof ContactValues, string>>;

export const EMPTY_CONTACT: ContactValues = {
  fullName: '',
  phone: '',
  email: '',
  topic: CONTACT_TOPICS[0].value,
  message: '',
};

/** Validates a contact request; an empty result means it can be sent. */
export function validateContact(values: ContactValues): ContactErrors {
  const errors: ContactErrors = {};
  if (!values.fullName.trim()) errors.fullName = 'Ingresa tu nombre.';
  if (!PHONE_PATTERN.test(values.phone.replace(/\s/g, ''))) errors.phone = 'Ingresa un celular de 9 dígitos.';
  if (values.email.trim() && !EMAIL_PATTERN.test(values.email.trim())) errors.email = 'Ingresa un correo válido.';
  if (values.message.trim().length < MIN_MESSAGE_LENGTH) {
    errors.message = `Cuéntanos tu requerimiento en al menos ${MIN_MESSAGE_LENGTH} caracteres.`;
  }
  return errors;
}

/** Builds the `mailto:` link that opens the visitor's mail client with the request. */
export function buildMailtoLink(values: ContactValues): string {
  const topicLabel = CONTACT_TOPICS.find((topic) => topic.value === values.topic)?.label ?? values.topic;
  const contactLines = [`Nombre: ${values.fullName}`, `Teléfono: ${values.phone}`];
  if (values.email) contactLines.push(`Correo: ${values.email}`);
  const body = `${contactLines.join('\n')}\n\n${values.message}`;
  return `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(`Consulta: ${topicLabel}`)}&body=${encodeURIComponent(body)}`;
}
