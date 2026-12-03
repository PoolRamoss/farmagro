import type { ReactNode } from 'react';
import type { ResourceStatus } from '../../../shared/hooks/useAsyncResource';
import { downloadCsv, type CsvRow } from '../../../shared/utils/csv';
import { CSV_HEADER_LABELS } from '../utils/csvHeaders';
import styles from '../Analytics.module.css';

export interface CardResource {
  status: ResourceStatus;
  error: string | null;
  reload: () => void;
}

interface ChartCardProps {
  title: string;
  subtitle?: string;
  resource: CardResource;
  /** True when the request succeeded but there is nothing to plot. */
  isEmpty: boolean;
  emptyMessage?: string;
  /** Rows offered as CSV download for this indicator. */
  exportRows?: CsvRow[];
  exportFileName?: string;
  wide?: boolean;
  children: ReactNode;
}

/**
 * Card that owns the states of one indicator: loading, error with retry,
 * empty and data. A failing endpoint never breaks the rest of the panel.
 */
export default function ChartCard({
  title,
  subtitle,
  resource,
  isEmpty,
  emptyMessage = 'No hay datos para este indicador.',
  exportRows,
  exportFileName,
  wide = false,
  children,
}: ChartCardProps) {
  const canExport = resource.status === 'success' && !isEmpty && exportRows && exportRows.length > 0;

  const renderBody = () => {
    if (resource.status === 'loading') return <div className={styles.cardState} role="status">Cargando indicador...</div>;
    if (resource.status === 'error') {
      return (
        <div className={`${styles.cardState} ${styles.cardError}`} role="alert">
          <p>{resource.error ?? 'No se pudo cargar el indicador.'}</p>
          <button type="button" className={styles.cardAction} onClick={resource.reload}>Reintentar</button>
        </div>
      );
    }
    if (isEmpty) return <div className={styles.cardState}>{emptyMessage}</div>;
    return children;
  };

  return (
    <section className={`${styles.card} ${wide ? styles.cardWide : ''}`} aria-busy={resource.status === 'loading'}>
      <header className={styles.cardHeader}>
        <div>
          <h2 className={styles.cardTitle}>{title}</h2>
          {subtitle && <p className={styles.cardSubtitle}>{subtitle}</p>}
        </div>
        {canExport && (
          <button
            type="button"
            className={styles.cardAction}
            onClick={() => downloadCsv(exportRows, exportFileName ?? title, CSV_HEADER_LABELS)}
            aria-label={`Descargar CSV de ${title}`}
          >
            CSV
          </button>
        )}
      </header>
      <div className={styles.cardBody}>{renderBody()}</div>
    </section>
  );
}
