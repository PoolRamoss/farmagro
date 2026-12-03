import { useCallback, useState } from 'react';

type FieldErrors<T> = Partial<Record<keyof T, string>>;

interface ValidatedFormOptions<T> {
  /** Validates one field against the whole form (for live feedback). */
  validateField: (field: keyof T, values: T) => string;
  /** Validates the complete form before submit. */
  validateForm: (values: T) => FieldErrors<T>;
}

/**
 * Form state with typed fields: each change re-validates the edited field, and
 * `validate()` checks everything before submit while keeping the entered values.
 */
export function useValidatedForm<T extends object>(initialValues: T, options: ValidatedFormOptions<T>) {
  const { validateField, validateForm } = options;
  const [values, setValues] = useState<T>(initialValues);
  const [errors, setErrors] = useState<FieldErrors<T>>({});

  const setField = useCallback(
    <K extends keyof T>(field: K, value: T[K]) => {
      const next = { ...values, [field]: value };
      setValues(next);
      setErrors((previousErrors) => ({ ...previousErrors, [field]: validateField(field, next) || undefined }));
    },
    [values, validateField],
  );

  const patchValues = useCallback((patch: Partial<T>) => {
    setValues((previous) => ({ ...previous, ...patch }));
  }, []);

  const validate = useCallback((): boolean => {
    const nextErrors = validateForm(values);
    setErrors(nextErrors);
    return Object.values(nextErrors).every((message) => !message);
  }, [validateForm, values]);

  return { values, errors, setField, patchValues, setErrors, validate };
}
