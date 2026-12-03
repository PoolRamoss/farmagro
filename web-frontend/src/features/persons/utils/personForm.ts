import {
  COMPANY_LAST_NAME_PLACEHOLDER,
  DOCUMENT_TYPE,
  EMAIL_PATTERN,
  PHONE_PATTERN,
  validateDocumentNumber,
  type DocumentType,
} from '../../../shared/constants/documents';
import { USER_ROLE, type UserRole } from '../../../shared/constants/roles';
import type { Person, PersonRequest } from '../types/person.types';

export interface PersonFormValues {
  documentType: DocumentType;
  documentNumber: string;
  firstNames: string;
  lastNames: string;
  phone: string;
  email: string;
  password: string;
  role: UserRole;
  address: string;
  ubigeoId: number | null;
}

export type PersonFormField = keyof PersonFormValues;
export type PersonFormErrors = Partial<Record<PersonFormField, string>>;

export const EMPTY_PERSON_FORM: PersonFormValues = {
  documentType: DOCUMENT_TYPE.dni,
  documentNumber: '',
  firstNames: '',
  lastNames: '',
  phone: '',
  email: '',
  password: '',
  role: USER_ROLE.customer,
  address: '',
  ubigeoId: null,
};

export function toPersonFormValues(person: Person | null): PersonFormValues {
  if (!person) return EMPTY_PERSON_FORM;
  return {
    documentType: person.documentType,
    documentNumber: person.documentNumber,
    firstNames: person.firstNames,
    lastNames: person.documentType === DOCUMENT_TYPE.ruc ? '' : person.lastNames,
    phone: person.phone,
    email: person.email,
    password: '',
    role: person.role,
    address: person.customer?.address ?? '',
    ubigeoId: person.customer?.ubigeoId ?? null,
  };
}

/** Validates a single field; used for real-time feedback while typing. */
export function validatePersonField(field: PersonFormField, values: PersonFormValues, isEdit: boolean): string {
  const isCompany = values.documentType === DOCUMENT_TYPE.ruc;
  const isCustomer = values.role === USER_ROLE.customer;
  switch (field) {
    case 'documentNumber':
      return validateDocumentNumber(values.documentType, values.documentNumber.trim());
    case 'firstNames':
      return values.firstNames.trim() ? '' : isCompany ? 'Ingresa la razón social.' : 'Ingresa los nombres.';
    case 'lastNames':
      return isCompany || values.lastNames.trim() ? '' : 'Ingresa los apellidos.';
    case 'phone':
      return PHONE_PATTERN.test(values.phone.trim()) ? '' : 'El teléfono debe tener 9 dígitos.';
    case 'email':
      return EMAIL_PATTERN.test(values.email.trim()) ? '' : 'Ingresa un correo válido.';
    case 'password':
      return isEdit || values.password.trim() ? '' : 'Ingresa una contraseña inicial.';
    case 'address':
      return !isCustomer || values.address.trim() ? '' : 'Ingresa la dirección del cliente.';
    case 'ubigeoId':
      return !isCustomer || values.ubigeoId ? '' : 'Selecciona el distrito de entrega.';
    default:
      return '';
  }
}

const VALIDATED_FIELDS: PersonFormField[] = [
  'documentNumber', 'firstNames', 'lastNames', 'phone', 'email', 'password', 'address', 'ubigeoId',
];

export function validatePersonForm(values: PersonFormValues, isEdit: boolean): PersonFormErrors {
  const errors: PersonFormErrors = {};
  for (const field of VALIDATED_FIELDS) {
    const message = validatePersonField(field, values, isEdit);
    if (message) errors[field] = message;
  }
  return errors;
}

export function toPersonRequest(values: PersonFormValues, isEdit: boolean): PersonRequest {
  const isCompany = values.documentType === DOCUMENT_TYPE.ruc;
  const request: PersonRequest = {
    documentType: values.documentType,
    documentNumber: values.documentNumber.trim(),
    firstNames: values.firstNames.trim(),
    lastNames: isCompany ? COMPANY_LAST_NAME_PLACEHOLDER : values.lastNames.trim(),
    phone: values.phone.trim(),
    email: values.email.trim(),
    role: values.role,
  };
  if (!isEdit || values.password.trim()) request.passwordHash = values.password;
  if (values.role === USER_ROLE.customer) {
    request.customer = { address: values.address.trim(), ubigeoId: values.ubigeoId ?? undefined };
  }
  return request;
}
