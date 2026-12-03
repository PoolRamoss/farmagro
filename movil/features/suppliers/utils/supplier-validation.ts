import type { SupplierFormValues } from '@/types/supplier.types';
import { FIELD_LIMITS, firstError, validators, type FieldErrors } from '@/utils/validators';

/** Mirrors SupplierDTO validation (ubigeo and a 9-digit phone are mandatory). */
export function validateSupplierForm(values: SupplierFormValues): FieldErrors<SupplierFormValues> {
  return {
    documentNumber: firstError(
      values.documentNumber,
      validators.required,
      validators.maxLength(FIELD_LIMITS.supplierDocumentNumberMax),
    ),
    businessName: firstError(values.businessName, validators.required, validators.maxLength(FIELD_LIMITS.nameMax)),
    phone: firstError(values.phone, validators.required, validators.phone),
    email: firstError(values.email, validators.required, validators.email, validators.maxLength(FIELD_LIMITS.nameMax)),
    address: firstError(values.address, validators.required, validators.maxLength(FIELD_LIMITS.nameMax)),
    ubigeoId: firstError(values.ubigeoId, validators.required, validators.positiveInteger),
  };
}
