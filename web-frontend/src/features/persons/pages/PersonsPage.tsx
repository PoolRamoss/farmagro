import { useState } from 'react';
import ExportControls from '../../../shared/components/ExportControls';
import ImportCatalogModal from '../../../shared/components/ImportCatalogModal';
import ListState from '../../../shared/components/ListState';
import NoticeBanner from '../../../shared/components/NoticeBanner';
import Pagination from '../../../shared/components/Pagination';
import { useCatalogExport } from '../../../shared/hooks/useCatalogExport';
import { useNotice } from '../../../shared/hooks/useNotice';
import { formatCount } from '../../../shared/utils/format';
import PersonFiltersPanel from '../components/PersonFiltersPanel';
import PersonFormModal from '../components/PersonFormModal';
import PersonsTable from '../components/PersonsTable';
import { usePersonActions } from '../hooks/usePersonActions';
import { usePersonsList } from '../hooks/usePersonsList';
import type { Person } from '../types/person.types';
import styles from '../../../shared/styles/AdminPage.module.css';

type EditorState = { mode: 'closed' } | { mode: 'create' } | { mode: 'edit'; person: Person };

/** Persons screen: composes the list hook, the action hook and the visual parts. */
export default function PersonsPage() {
  const [editor, setEditor] = useState<EditorState>({ mode: 'closed' });
  const [showImport, setShowImport] = useState(false);
  const { notice, notify, dismiss } = useNotice();
  const list = usePersonsList();
  const actions = usePersonActions({ notify, onChanged: list.persons.reload });
  const exporter = useCatalogExport('persons', 'personas_farmagro', notify);
  const editingPerson = editor.mode === 'edit' ? editor.person : null;

  return (
    <div className={styles.page}>
      <div className={styles.pageHeader}>
        <div>
          <h1 className={styles.pageTitle}>Personas</h1>
          <p className={styles.pageSubtitle}>{formatCount(list.filteredPersons.length, 'resultado', 'resultados')}</p>
        </div>
        <div className={styles.headerActions}>
          <button type="button" className={`${styles.btnSecondary} ${styles.btnSmall}`} onClick={list.persons.reload}
            disabled={list.persons.status === 'loading'}>
            Actualizar
          </button>
          <ExportControls onExport={(format, status) => void exporter.exportFile(format, status)}
            disabled={exporter.isExporting} />
          <button type="button" className={`${styles.btnSecondary} ${styles.btnSmall}`} onClick={() => setShowImport(true)}>
            Carga masiva
          </button>
          <button type="button" className={styles.btnPrimary} onClick={() => setEditor({ mode: 'create' })}>
            + Nueva persona
          </button>
        </div>
      </div>

      <NoticeBanner notice={notice} onDismiss={dismiss} />

      <PersonFiltersPanel filters={list.filters} activeCount={list.activeFilterCount}
        onChange={list.updateFilter} onClear={list.clearFilters} />

      <div className={styles.tableWrapper}>
        <ListState
          status={list.persons.status}
          error={list.persons.error}
          totalCount={list.persons.data.length}
          visibleCount={list.filteredPersons.length}
          onRetry={list.persons.reload}
          onClearFilters={list.clearFilters}
          icon="👥"
          loadingMessage="Cargando personas..."
          emptyMessage="Aún no hay personas registradas con este estado."
          noMatchesMessage="Ninguna persona coincide con la búsqueda o los filtros aplicados."
        >
          <PersonsTable
            persons={list.pagination.pageItems}
            onEdit={(person) => setEditor({ mode: 'edit', person })}
            onToggleStatus={(person) => void actions.toggleStatus(person)}
          />
          <Pagination
            currentPage={list.pagination.currentPage}
            totalPages={list.pagination.totalPages}
            totalItems={list.pagination.totalItems}
            pageSize={list.pagination.pageSize}
            onPageChange={list.pagination.setPage}
            onPageSizeChange={list.pagination.setPageSize}
          />
        </ListState>
      </div>

      {editor.mode !== 'closed' && (
        <PersonFormModal
          key={editingPerson?.id ?? 'new'}
          person={editingPerson}
          onClose={() => setEditor({ mode: 'closed' })}
          onSave={(request) => actions.save(editingPerson, request)}
        />
      )}

      {showImport && (
        <ImportCatalogModal
          resource="persons"
          title="Carga masiva de personas"
          subtitle="Importación de personal y clientes mediante Excel (.xlsx) o CSV"
          description={<>Puedes cargar clientes o personal en lote usando archivos <strong>.xlsx</strong> o <strong>.csv</strong>. La plantilla incluye las columnas requeridas y filas de ejemplo para reemplazar con tus datos.</>}
          templateFileName="plantilla_personas_farmagro.xlsx"
          onClose={() => setShowImport(false)}
          onImported={(count) => {
            notify(`Carga masiva completada: ${count} registros importados.`);
            list.persons.reload();
          }}
        />
      )}
    </div>
  );
}
