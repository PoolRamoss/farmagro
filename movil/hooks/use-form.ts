import { useCallback, useState } from 'react';
import { hasErrors, type FieldErrors } from '@/utils/validators';

export interface FormState<T> {
  values: T;
  errors: FieldErrors<T>;
  setField: <K extends keyof T>(field: K, value: T[K]) => void;
  /** Runs `validate` over the current values, stores the errors and returns true when there are none. */
  validate: () => boolean;
}

/**
 * Holds form values and per-field errors. Initial values are read once, so a form that edits another
 * record must be remounted with `key={record.id}` instead of syncing props through an effect.
 */
export function useForm<T>(initialValues: T, validateValues: (values: T) => FieldErrors<T>): FormState<T> {
  const [values, setValues] = useState<T>(initialValues);
  const [errors, setErrors] = useState<FieldErrors<T>>({});

  const setField = useCallback(<K extends keyof T>(field: K, value: T[K]) => {
    setValues((current) => ({ ...current, [field]: value }));
    setErrors((current) => (current[field] ? { ...current, [field]: undefined } : current));
  }, []);

  const validate = useCallback(() => {
    const nextErrors = validateValues(values);
    setErrors(nextErrors);
    return !hasErrors(nextErrors);
  }, [validateValues, values]);

  return { values, errors, setField, validate };
}
