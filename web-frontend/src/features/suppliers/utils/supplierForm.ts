import { DOCUMENT_TYPE, EMAIL_PATTERN, PHONE_PATTERN, validateDocumentNumber } from '../../../shared/constants/documents';
import type { Supplier, SupplierDocumentType, SupplierRequest } from '../types/supplier.types';

export interface SupplierFormValues {
  documentType: SupplierDocumentType;
  documentNumber: string;
  businessName: string;
  contactName: string;
  phone: string;
  email: string;
  address: string;
  ubigeoId: number | null;
  productCategories: string[];
}

export type SupplierFormErrors = Partial<Record<keyof SupplierFormValues, string>>;

export function toSupplierFormValues(supplier: Supplier | null): SupplierFormValues {
  return {
    documentType: supplier?.documentType ?? DOCUMENT_TYPE.ruc,
    documentNumber: supplier?.documentNumber ?? '',
    businessName: supplier?.businessName ?? '',
    contactName: supplier?.contactName ?? '',
    phone: supplier?.phone ?? '',
    email: supplier?.email ?? '',
    address: supplier?.address ?? '',
    ubigeoId: supplier?.ubigeoId ?? null,
    productCategories: supplier?.productCategories ?? [],
  };
}

export function validateSupplierField(field: keyof SupplierFormValues, values: SupplierFormValues): string {
  switch (field) {
    case 'documentNumber':
      return validateDocumentNumber(values.documentType, values.documentNumber.trim());
    case 'businessName':
      return values.businessName.trim() ? '' : 'Ingresa la razón social.';
    case 'phone':
      return PHONE_PATTERN.test(values.phone.trim()) ? '' : 'El teléfono debe tener 9 dígitos.';
    case 'email':
      return EMAIL_PATTERN.test(values.email.trim()) ? '' : 'Ingresa un correo válido.';
    case 'address':
      return values.address.trim() ? '' : 'Ingresa la dirección fiscal.';
    case 'ubigeoId':
      return values.ubigeoId ? '' : 'Selecciona la ubicación.';
    default:
      return '';
  }
}

const VALIDATED_FIELDS: Array<keyof SupplierFormValues> = [
  'documentNumber', 'businessName', 'phone', 'email', 'address', 'ubigeoId',
];

export function validateSupplierForm(values: SupplierFormValues): SupplierFormErrors {
  const errors: SupplierFormErrors = {};
  for (const field of VALIDATED_FIELDS) {
    const message = validateSupplierField(field, values);
    if (message) errors[field] = message;
  }
  return errors;
}

export function toSupplierRequest(values: SupplierFormValues): SupplierRequest {
  return {
    documentType: values.documentType,
    documentNumber: values.documentNumber.trim(),
    businessName: values.businessName.trim(),
    contactName: values.contactName.trim() || undefined,
    phone: values.phone.trim(),
    email: values.email.trim(),
    address: values.address.trim(),
    ubigeoId: values.ubigeoId ?? undefined,
    productCategories: values.productCategories,
  };
}
