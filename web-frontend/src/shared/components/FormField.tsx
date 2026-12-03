import { useId, type ReactNode } from 'react';
import formStyles from '../styles/Form.module.css';

/** Props every control must spread to stay linked with its label, hint and error. */
export interface FieldControlProps {
  id: string;
  'aria-invalid': boolean;
  'aria-describedby'?: string;
}

interface FormFieldProps {
  label: string;
  error?: string;
  hint?: ReactNode;
  className?: string;
  children: (controlProps: FieldControlProps) => ReactNode;
}

/**
 * Associates a label (`htmlFor`/`id`) and its validation message
 * (`aria-describedby` + `aria-invalid`) with the rendered control.
 */
export default function FormField({ label, error, hint, className, children }: FormFieldProps) {
  const id = useId();
  const errorId = `${id}-error`;
  const hintId = `${id}-hint`;
  const describedBy = [error ? errorId : null, hint ? hintId : null].filter(Boolean).join(' ');

  return (
    <div className={`${formStyles.field} ${className ?? ''}`}>
      <label htmlFor={id} className={formStyles.label}>{label}</label>
      {children({
        id,
        'aria-invalid': Boolean(error),
        'aria-describedby': describedBy || undefined,
      })}
      {hint && <span id={hintId} className={formStyles.hint}>{hint}</span>}
      {error && (
        <span id={errorId} className={formStyles.errorText} role="alert">
          {error}
        </span>
      )}
    </div>
  );
}
