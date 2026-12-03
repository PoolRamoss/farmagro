import { useState } from 'react';
import ExportControls from '../../../shared/components/ExportControls';
import ImportCatalogModal from '../../../shared/components/ImportCatalogModal';
import ListState from '../../../shared/components/ListState';
import NoticeBanner from '../../../shared/components/NoticeBanner';
import Pagination from '../../../shared/components/Pagination';
import { useCatalogExport } from '../../../shared/hooks/useCatalogExport';
import { useNotice } from '../../../shared/hooks/useNotice';
import { formatCount } from '../../../shared/utils/format';
import SupplierFiltersPanel from '../components/SupplierFiltersPanel';
import SupplierFormModal from '../components/SupplierFormModal';
import SuppliersTable from '../components/SuppliersTable';
import { useSupplierActions } from '../hooks/useSupplierActions';
import { useSuppliersList } from '../hooks/useSuppliersList';
import type { Supplier } from '../types/supplier.types';
import styles from '../../../shared/styles/AdminPage.module.css';

type EditorState = { mode: 'closed' } | { mode: 'create' } | { mode: 'edit'; supplier: Supplier };

/** Suppliers screen: composes the list hook, the action hook and the visual parts. */
export default function SuppliersPage() {
  const [editor, setEditor] = useState<EditorState>({ mode: 'closed' });
  const [showImport, setShowImport] = useState(false);
  const { notice, notify, dismiss } = useNotice();
  const list = useSuppliersList();
  const actions = useSupplierActions({ notify, onChanged: list.suppliers.reload });
  const exporter = useCatalogExport('suppliers', 'proveedores_farmagro', notify);
  const editingSupplier = editor.mode === 'edit' ? editor.supplier : null;

  return (
    <div className={styles.page}>
      <div className={styles.pageHeader}>
        <div>
          <h1 className={styles.pageTitle}>Proveedores</h1>
          <p className={styles.pageSubtitle}>
            {formatCount(list.filteredSuppliers.length, 'proveedor', 'proveedores')} · Empresas abastecedoras
          </p>
        </div>
        <div className={styles.headerActions}>
          <ExportControls onExport={(format, status) => void exporter.exportFile(format, status)}
            disabled={exporter.isExporting} />
          <button type="button" className={`${styles.btnSecondary} ${styles.btnSmall}`} onClick={() => setShowImport(true)}>
            Carga masiva
          </button>
          <button type="button" className={styles.btnPrimary} onClick={() => setEditor({ mode: 'create' })}>
            + Nuevo proveedor
          </button>
        </div>
      </div>

      <NoticeBanner notice={notice} onDismiss={dismiss} />

      <SupplierFiltersPanel filters={list.filters} activeCount={list.activeFilterCount}
        onChange={list.updateFilter} onClear={list.clearFilters} />

      <div className={styles.tableWrapper}>
        <ListState
          status={list.suppliers.status}
          error={list.suppliers.error}
          totalCount={list.suppliers.data.length}
          visibleCount={list.filteredSuppliers.length}
          onRetry={list.suppliers.reload}
          onClearFilters={list.clearFilters}
          icon="🏭"
          loadingMessage="Cargando proveedores..."
          emptyMessage="Aún no hay proveedores registrados con este estado."
          noMatchesMessage="Ningún proveedor coincide con la búsqueda o los filtros aplicados."
        >
          <SuppliersTable
            suppliers={list.pagination.pageItems}
            onEdit={(supplier) => setEditor({ mode: 'edit', supplier })}
            onToggleStatus={(supplier) => void actions.toggleStatus(supplier)}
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
        <SupplierFormModal
          key={editingSupplier?.id ?? 'new'}
          supplier={editingSupplier}
          onClose={() => setEditor({ mode: 'closed' })}
          onSave={(request) => actions.save(editingSupplier, request)}
        />
      )}

      {showImport && (
        <ImportCatalogModal
          resource="suppliers"
          title="Carga masiva de proveedores"
          subtitle="Importación de empresas abastecedoras mediante Excel (.xlsx) o CSV"
          description={<>Puedes cargar proveedores en lote usando archivos <strong>.xlsx</strong> o <strong>.csv</strong>. La plantilla incluye las columnas requeridas (RUC, contacto, ubigeo, categorías, certificaciones) y filas de ejemplo.</>}
          templateFileName="plantilla_proveedores_farmagro.xlsx"
          onClose={() => setShowImport(false)}
          onImported={(count) => {
            notify(`Carga masiva completada: ${count} registros importados.`);
            list.suppliers.reload();
          }}
        />
      )}
    </div>
  );
}
