import { useState } from 'react';
import type { ExportFormat } from '../api/catalogExport';
import {
  RECORD_STATUS_FILTER_LABELS,
  RECORD_STATUS_FILTERS,
  isRecordStatusFilter,
  type RecordStatusFilter,
} from '../constants/transactionStatus';
import { onValidOption } from '../utils/formEvents';
import styles from '../styles/AdminPage.module.css';

interface ExportControlsProps {
  onExport: (format: ExportFormat, status: RecordStatusFilter) => void;
  disabled: boolean;
}

/** Status selector (Todos / Activos / Inactivos) plus the Excel and PDF export buttons of a catalog. */
export default function ExportControls({ onExport, disabled }: ExportControlsProps) {
  const [status, setStatus] = useState<RecordStatusFilter>('all');

  return (
    <div className={styles.exportControls} role="group" aria-label="Exportar registros">
      <select
        className={styles.exportSelect}
        value={status}
        onChange={onValidOption(isRecordStatusFilter, setStatus)}
        aria-label="Estado de los registros a exportar"
        disabled={disabled}
      >
        {RECORD_STATUS_FILTERS.map((option) => (
          <option key={option} value={option}>{RECORD_STATUS_FILTER_LABELS[option]}</option>
        ))}
      </select>
      <button type="button" className={`${styles.btnSecondary} ${styles.btnSmall}`}
        onClick={() => onExport('excel', status)} disabled={disabled}>
        Exportar Excel
      </button>
      <button type="button" className={`${styles.btnSecondary} ${styles.btnSmall}`}
        onClick={() => onExport('pdf', status)} disabled={disabled}>
        Exportar PDF
      </button>
    </div>
  );
}
