export const DOCUMENT_TYPES = ['DNI', 'CE', 'RUC', 'PAS'] as const;
export type DocumentType = (typeof DOCUMENT_TYPES)[number];

/** Named access to each document type, so consumers never repeat the raw strings. */
export const DOCUMENT_TYPE = {
  dni: 'DNI',
  foreignerCard: 'CE',
  ruc: 'RUC',
  passport: 'PAS',
} as const satisfies Record<string, DocumentType>;

export function isDocumentType(value: unknown): value is DocumentType {
  return typeof value === 'string' && (DOCUMENT_TYPES as readonly string[]).includes(value);
}

export const DOCUMENT_TYPE_LABELS: Record<DocumentType, string> = {
  DNI: 'DNI',
  CE: 'Carné de Extranjería',
  RUC: 'RUC',
  PAS: 'Pasaporte',
};

/** Validation rules for Peruvian identity documents (SUNAT / RENIEC). */
export const DOCUMENT_PATTERNS = {
  DNI: /^\d{8}$/,
  RUC: /^(10|15|17|20)\d{9}$/,
  OTHER: /^[A-Za-z0-9]{4,12}$/,
} as const;

export const DOCUMENT_MAX_LENGTH: Record<DocumentType, number> = {
  DNI: 8,
  RUC: 11,
  CE: 12,
  PAS: 12,
};

/** Placeholder stored as last name for companies registered with RUC. */
export const COMPANY_LAST_NAME_PLACEHOLDER = '-';

/**
 * Phone format checked before sending: exactly 9 digits. Letters, spaces, symbols and other lengths are rejected.
 * Shared by the register, person, supplier and contact forms.
 */
export const PHONE_PATTERN = /^\d{9}$/;
export const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validateDocumentNumber(documentType: DocumentType, value: string): string {
  if (documentType === DOCUMENT_TYPE.dni && !DOCUMENT_PATTERNS.DNI.test(value)) {
    return 'El DNI debe tener exactamente 8 dígitos.';
  }
  if (documentType === DOCUMENT_TYPE.ruc && !DOCUMENT_PATTERNS.RUC.test(value)) {
    return 'El RUC debe tener 11 dígitos y empezar con 10, 15, 17 o 20.';
  }
  if ((documentType === DOCUMENT_TYPE.foreignerCard || documentType === DOCUMENT_TYPE.passport) && !DOCUMENT_PATTERNS.OTHER.test(value)) {
    return 'El documento debe tener entre 4 y 12 caracteres alfanuméricos.';
  }
  return '';
}
