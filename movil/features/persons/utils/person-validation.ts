import type { PersonFormValues } from '@/types/person.types';
import { FIELD_LIMITS, firstError, personDocumentError, validators, type FieldErrors } from '@/utils/validators';

/** Mirrors PersonDTO validation; the password is only mandatory when creating. */
export function validatePersonForm(values: PersonFormValues, isEdit: boolean): FieldErrors<PersonFormValues> {
  const errors: FieldErrors<PersonFormValues> = {
    documentNumber: firstError(
      values.documentNumber,
      validators.required,
      validators.maxLength(FIELD_LIMITS.documentNumberMax),
      (value) => personDocumentError(values.documentType, value),
    ),
    firstNames: firstError(values.firstNames, validators.required, validators.maxLength(FIELD_LIMITS.nameMax)),
    lastNames: firstError(
      values.lastNames,
      ...(values.documentType === 'RUC' ? [] : [validators.required]),
      validators.maxLength(FIELD_LIMITS.nameMax),
    ),
    phone: firstError(values.phone, validators.phone),
    email: firstError(values.email, validators.required, validators.email, validators.maxLength(FIELD_LIMITS.nameMax)),
  };
  if (!isEdit || values.password.trim()) {
    errors.password = firstError(
      values.password,
      validators.required,
      validators.minLength(FIELD_LIMITS.passwordMin),
      validators.maxLength(FIELD_LIMITS.passwordMax),
    );
  }
  if (values.role === 'CLIENT') {
    errors.address = firstError(values.address, validators.required);
    errors.ubigeoId = firstError(values.ubigeoId, validators.required, validators.positiveInteger);
  }
  return errors;
}
