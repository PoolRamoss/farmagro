import type { ReactNode } from 'react';
import type { ResourceStatus } from '../hooks/useAsyncResource';
import styles from '../styles/AdminPage.module.css';

interface ListStateProps {
  status: ResourceStatus;
  error: string | null;
  /** Number of records loaded from the server, before filters. */
  totalCount: number;
  /** Number of records left after applying search and filters. */
  visibleCount: number;
  onRetry: () => void;
  onClearFilters: () => void;
  icon: string;
  loadingMessage: string;
  emptyMessage: string;
  noMatchesMessage: string;
  children: ReactNode;
}

/**
 * Renders exactly one of the list states: loading, error (with retry),
 * empty collection, no matches for the active filters, or the data.
 */
export default function ListState({
  status,
  error,
  totalCount,
  visibleCount,
  onRetry,
  onClearFilters,
  icon,
  loadingMessage,
  emptyMessage,
  noMatchesMessage,
  children,
}: ListStateProps) {
  if (status === 'loading' && totalCount === 0) {
    return <div className={styles.loading} role="status">{loadingMessage}</div>;
  }

  if (status === 'error') {
    return (
      <div className={styles.errorState} role="alert">
        <p>{error ?? 'No se pudo cargar la información.'}</p>
        <button type="button" className={styles.btnSecondary} onClick={onRetry}>Reintentar</button>
      </div>
    );
  }

  if (totalCount === 0) {
    return (
      <div className={styles.emptyState}>
        <div className={styles.emptyIcon} aria-hidden="true">{icon}</div>
        <p>{emptyMessage}</p>
      </div>
    );
  }

  if (visibleCount === 0) {
    return (
      <div className={styles.emptyState}>
        <div className={styles.emptyIcon} aria-hidden="true">🔍</div>
        <p>{noMatchesMessage}</p>
        <button type="button" className={styles.btnSecondary} onClick={onClearFilters}>
          Limpiar filtros y ver todo
        </button>
      </div>
    );
  }

  return <>{children}</>;
}
