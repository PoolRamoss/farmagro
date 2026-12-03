import { useId, type ReactNode } from 'react';
import type { FieldControlProps } from '../../../shared/components/FormField';
import styles from '../Auth.module.css';

interface AuthFieldProps {
  label: string;
  error?: string;
  children: (controlProps: FieldControlProps) => ReactNode;
}

/** Labelled control for auth screens, wired to its error through aria attributes. */
export default function AuthField({ label, error, children }: AuthFieldProps) {
  const id = useId();
  const errorId = `${id}-error`;
  return (
    <div className={styles.field}>
      <label htmlFor={id} className={styles.label}>{label}</label>
      {children({ id, 'aria-invalid': Boolean(error), 'aria-describedby': error ? errorId : undefined })}
      {error && <span id={errorId} className={styles.fieldError} role="alert">{error}</span>}
    </div>
  );
}
