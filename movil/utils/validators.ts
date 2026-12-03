// Limits mirror the backend DTO validation so the user sees the error before the request is sent.
export const FIELD_LIMITS = {
  documentNumberMax: 12,
  supplierDocumentNumberMax: 11,
  phoneDigits: 9,
  passwordMin: 6,
  passwordMax: 50,
  nameMax: 150,
  productDescriptionMin: 10,
  productDescriptionMax: 300,
  sanitaryRegistrationMax: 100,
  imageUrlMax: 255,
} as const;

type Validator = (value: string) => string | undefined;

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_PATTERN = new RegExp(`^\\d{${FIELD_LIMITS.phoneDigits}}$`);
const POSITIVE_INTEGER_PATTERN = /^[1-9]\d*$/;
const HTTP_URL_PATTERN = /^https?:\/\//;

export const validators = {
  required: (value: string): string | undefined => (value.trim() ? undefined : 'Campo requerido.'),

  email: (value: string): string | undefined => (EMAIL_PATTERN.test(value.trim()) ? undefined : 'Ingresa un correo válido.'),

  phone: (value: string): string | undefined =>
    PHONE_PATTERN.test(value.trim()) ? undefined : `Debe tener ${FIELD_LIMITS.phoneDigits} dígitos.`,

  maxLength:
    (max: number): Validator =>
    (value) =>
      value.trim().length <= max ? undefined : `Máximo ${max} caracteres.`,

  minLength:
    (min: number): Validator =>
    (value) =>
      value.trim().length >= min ? undefined : `Mínimo ${min} caracteres.`,

  positiveInteger: (value: string): string | undefined =>
    POSITIVE_INTEGER_PATTERN.test(value.trim()) ? undefined : 'Debe ser un número entero mayor a 0.',

  httpUrl: (value: string): string | undefined =>
    !value.trim() || HTTP_URL_PATTERN.test(value.trim()) ? undefined : 'La URL debe comenzar con http:// o https://',
};

/** Mirrors PersonValidator's document rules, including type-specific DNI and RUC checks. */
export function personDocumentError(documentType: string, rawValue: string): string | undefined {
  const value = rawValue.trim();
  if (!value) return undefined; // The caller applies the required rule first.
  if (documentType === 'DNI' && !/^\d{8}$/.test(value)) return 'El DNI debe tener exactamente 8 dígitos numéricos.';
  if (documentType === 'RUC' && !/^(10|15|17|20)\d{9}$/.test(value)) {
    return 'El RUC debe tener 11 dígitos y comenzar con 10, 15, 17 o 20.';
  }
  if ((documentType === 'CE' || documentType === 'PAS') && !/^[A-Za-z0-9]{4,12}$/.test(value)) {
    return 'Debe tener entre 4 y 12 caracteres alfanuméricos.';
  }
  return undefined;
}

/** Runs validators in order and returns the first message, if any. */
export function firstError(value: string, ...rules: Validator[]): string | undefined {
  for (const rule of rules) {
    const message = rule(value);
    if (message) return message;
  }
  return undefined;
}

export type FieldErrors<T> = Partial<Record<keyof T, string>>;

export function hasErrors<T>(errors: FieldErrors<T>): boolean {
  return Object.values(errors).some(Boolean);
}
