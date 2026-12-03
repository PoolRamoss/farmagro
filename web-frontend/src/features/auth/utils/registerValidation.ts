import {
  COMPANY_LAST_NAME_PLACEHOLDER,
  DOCUMENT_TYPE,
  EMAIL_PATTERN,
  PHONE_PATTERN,
  validateDocumentNumber,
  type DocumentType,
} from '../../../shared/constants/documents';
import type { RegisterRequest } from '../types/auth.types';

export const MIN_PASSWORD_LENGTH = 6;

export interface RegisterFormValues {
  documentType: DocumentType;
  documentNumber: string;
  firstNames: string;
  lastNames: string;
  businessName: string;
  phone: string;
  email: string;
  password: string;
  confirmPassword: string;
  address: string;
  ubigeoId: number | null;
}

export type RegisterFormErrors = Partial<Record<keyof RegisterFormValues, string>>;

export const EMPTY_REGISTER_FORM: RegisterFormValues = {
  documentType: DOCUMENT_TYPE.dni,
  documentNumber: '',
  firstNames: '',
  lastNames: '',
  businessName: '',
  phone: '',
  email: '',
  password: '',
  confirmPassword: '',
  address: '',
  ubigeoId: null,
};

/** Validates every field and returns one actionable message per invalid field. */
export function validateRegisterForm(values: RegisterFormValues): RegisterFormErrors {
  const errors: RegisterFormErrors = {};
  const isCompany = values.documentType === DOCUMENT_TYPE.ruc;

  const documentError = validateDocumentNumber(values.documentType, values.documentNumber.trim());
  if (documentError) errors.documentNumber = documentError;

  if (isCompany) {
    if (!values.businessName.trim()) errors.businessName = 'Ingresa la razón social de la empresa.';
  } else {
    if (!values.firstNames.trim()) errors.firstNames = 'Ingresa tus nombres.';
    if (!values.lastNames.trim()) errors.lastNames = 'Ingresa tus apellidos.';
  }

  // The phone is optional, but when it is filled in it must be exactly 9 digits: letters block the submit.
  if (values.phone.trim() && !PHONE_PATTERN.test(values.phone.trim())) {
    errors.phone = 'El teléfono debe tener 9 dígitos.';
  }
  if (!EMAIL_PATTERN.test(values.email.trim())) errors.email = 'Ingresa un correo válido, por ejemplo tu@correo.com.';
  if (!values.address.trim()) errors.address = 'Indica la dirección o referencia de tu parcela o fundo.';
  if (!values.ubigeoId) errors.ubigeoId = 'Selecciona el distrito de entrega.';

  if (values.password.length < MIN_PASSWORD_LENGTH) {
    errors.password = `La contraseña debe tener al menos ${MIN_PASSWORD_LENGTH} caracteres.`;
  }
  if (values.confirmPassword !== values.password) {
    errors.confirmPassword = 'Las contraseñas no coinciden.';
  }

  return errors;
}

/**
 * District of the form: the one the customer picked while it belongs to the selected province, otherwise the
 * first district of that province (or none while the catalog is empty).
 */
export function resolveDistrictId(selectedId: number | null, districts: ReadonlyArray<{ ubigeoId: number }>): number | null {
  if (selectedId && districts.some((district) => district.ubigeoId === selectedId)) return selectedId;
  return districts[0]?.ubigeoId ?? null;
}

/** Builds the backend payload; companies store their business name as first names. */
export function toRegisterRequest(values: RegisterFormValues): RegisterRequest {
  const isCompany = values.documentType === DOCUMENT_TYPE.ruc;
  return {
    documentType: values.documentType,
    documentNumber: values.documentNumber.trim(),
    firstNames: isCompany ? values.businessName.trim() : values.firstNames.trim(),
    lastNames: isCompany ? COMPANY_LAST_NAME_PLACEHOLDER : values.lastNames.trim(),
    phone: values.phone.trim() || undefined,
    email: values.email.trim(),
    password: values.password,
    address: values.address.trim(),
    ubigeoId: values.ubigeoId ?? undefined,
  };
}
