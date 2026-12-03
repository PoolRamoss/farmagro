import { useState, type ChangeEvent, type ReactNode } from 'react';
import {
  downloadCatalogTemplate,
  importCatalogFile,
  type CatalogImportResource,
  type ImportResult,
} from '../api/catalogImport';
import { useAsyncAction } from '../hooks/useAsyncAction';
import Modal from './Modal';
import formStyles from '../styles/Form.module.css';
import pageStyles from '../styles/AdminPage.module.css';
import styles from './ImportCatalogModal.module.css';

const ACCEPTED_FILES = '.xlsx,.xls,.csv';

interface ImportCatalogModalProps {
  resource: CatalogImportResource;
  title: string;
  subtitle: string;
  /** What the rows of this catalog contain, shown next to the template download. */
  description: ReactNode;
  templateFileName: string;
  onClose: () => void;
  onImported: (importedCount: number) => void;
}

/** "Carga masiva" of a catalog: template download, file picker, upload and the per-row import summary. */
export default function ImportCatalogModal({
  resource,
  title,
  subtitle,
  description,
  templateFileName,
  onClose,
  onImported,
}: ImportCatalogModalProps) {
  const [file, setFile] = useState<File | null>(null);
  const [result, setResult] = useState<ImportResult | null>(null);
  const upload = useAsyncAction();
  const template = useAsyncAction();
  const fileInputId = `${resource}-import-file`;

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const selected = event.target.files?.[0] ?? null;
    setFile(selected);
    setResult(null);
    upload.reset();
  };

  const handleUpload = async () => {
    if (!file) return;
    await upload.run(async () => {
      const importResult = await importCatalogFile(resource, file);
      setResult(importResult);
      if (importResult.importedCount > 0) onImported(importResult.importedCount);
    });
  };

  return (
    <Modal
      size="md"
      title={title}
      subtitle={subtitle}
      onClose={onClose}
      closeDisabled={upload.isPending}
      footer={
        <>
          <button type="button" className={pageStyles.btnSecondary} onClick={onClose} disabled={upload.isPending}>
            Cerrar
          </button>
          <button type="button" className={pageStyles.btnPrimary} onClick={handleUpload}
            disabled={!file || upload.isPending}>
            {upload.isPending ? 'Procesando carga...' : 'Iniciar carga masiva'}
          </button>
        </>
      }
    >
      <div className={formStyles.callout}>
        <strong>¿No sabes cómo ingresar los datos? Descarga la plantilla de ejemplo.</strong>
        <span>{description}</span>
        <div>
          <button type="button" className={`${pageStyles.btnPrimary} ${pageStyles.btnSmall}`}
            onClick={() => void template.run(() => downloadCatalogTemplate(resource, templateFileName))}
            disabled={template.isPending}>
            {template.isPending ? 'Descargando...' : 'Descargar plantilla (.xlsx)'}
          </button>
        </div>
        {template.error && <span className={formStyles.errorText} role="alert">{template.error}</span>}
      </div>

      <div className={formStyles.field}>
        <label htmlFor={fileInputId} className={formStyles.label}>Seleccionar archivo (.xlsx, .csv)</label>
        <input id={fileInputId} type="file" accept={ACCEPTED_FILES} onChange={handleFileChange}
          className={styles.fileInput} aria-describedby={`${fileInputId}-hint`} />
        <span id={`${fileInputId}-hint`} className={formStyles.hint}>
          {file ? `${file.name} · ${(file.size / 1024).toFixed(1)} KB` : 'Formatos permitidos: .xlsx, .xls, .csv'}
        </span>
      </div>

      {upload.error && <div className={formStyles.formError} role="alert">{upload.error}</div>}

      {result && (
        <section className={styles.summary} aria-live="polite">
          <h3 className={styles.summaryTitle}>Resumen de importación</h3>
          <div className={styles.summaryGrid}>
            <div className={styles.summaryCard}>
              <span className={styles.summaryLabel}>Total leídos</span>
              <span className={styles.summaryValue}>{result.totalRows}</span>
            </div>
            <div className={`${styles.summaryCard} ${styles.summaryCardSuccess}`}>
              <span className={styles.summaryLabel}>Importados</span>
              <span className={styles.summaryValue}>{result.importedCount}</span>
            </div>
            <div className={`${styles.summaryCard} ${result.errorCount > 0 ? styles.summaryCardError : styles.summaryCardSuccess}`}>
              <span className={styles.summaryLabel}>Errores</span>
              <span className={styles.summaryValue}>{result.errorCount}</span>
            </div>
          </div>
          {result.errors.length > 0 && (
            <ul className={styles.errorList} aria-label="Detalle de observaciones">
              {result.errors.map((message, index) => (
                <li key={`${index}-${message}`}>{message}</li>
              ))}
            </ul>
          )}
        </section>
      )}
    </Modal>
  );
}
