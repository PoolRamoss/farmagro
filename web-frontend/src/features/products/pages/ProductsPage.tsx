import { useState } from 'react';
import ExportControls from '../../../shared/components/ExportControls';
import ImportCatalogModal from '../../../shared/components/ImportCatalogModal';
import ListState from '../../../shared/components/ListState';
import NoticeBanner from '../../../shared/components/NoticeBanner';
import Pagination from '../../../shared/components/Pagination';
import { useCatalogExport } from '../../../shared/hooks/useCatalogExport';
import { useNotice } from '../../../shared/hooks/useNotice';
import { formatCount } from '../../../shared/utils/format';
import ProductFiltersPanel from '../components/ProductFiltersPanel';
import ProductFormModal from '../components/ProductFormModal';
import ProductsTable from '../components/ProductsTable';
import { useProductActions } from '../hooks/useProductActions';
import { useProductsList } from '../hooks/useProductsList';
import type { Product } from '../types/product.types';
import styles from '../../../shared/styles/AdminPage.module.css';

type EditorState = { mode: 'closed' } | { mode: 'create' } | { mode: 'edit'; product: Product };

/** Products screen: composes the list hook, the action hook and the visual parts. */
export default function ProductsPage() {
  const [editor, setEditor] = useState<EditorState>({ mode: 'closed' });
  const [showImport, setShowImport] = useState(false);
  const { notice, notify, dismiss } = useNotice();
  const list = useProductsList();
  const actions = useProductActions({ notify, onChanged: list.products.reload });
  const exporter = useCatalogExport('products', 'productos_farmagro', notify);
  const editingProduct = editor.mode === 'edit' ? editor.product : null;

  return (
    <div className={styles.page}>
      <div className={styles.pageHeader}>
        <div>
          <h1 className={styles.pageTitle}>Productos</h1>
          <p className={styles.pageSubtitle}>
            {formatCount(list.filteredProducts.length, 'producto', 'productos')} · Catálogo agroquímico
          </p>
        </div>
        <div className={styles.headerActions}>
          <ExportControls onExport={(format, status) => void exporter.exportFile(format, status)}
            disabled={exporter.isExporting} />
          <button type="button" className={`${styles.btnSecondary} ${styles.btnSmall}`} onClick={() => setShowImport(true)}>
            Carga masiva
          </button>
          <button type="button" className={styles.btnPrimary} onClick={() => setEditor({ mode: 'create' })}>
            + Nuevo producto
          </button>
        </div>
      </div>

      <NoticeBanner notice={notice} onDismiss={dismiss} />

      <ProductFiltersPanel filters={list.filters} activeCount={list.activeFilterCount}
        onChange={list.updateFilter} onClear={list.clearFilters} />

      <div className={styles.tableWrapper}>
        <ListState
          status={list.products.status}
          error={list.products.error}
          totalCount={list.products.data.length}
          visibleCount={list.filteredProducts.length}
          onRetry={list.products.reload}
          onClearFilters={list.clearFilters}
          icon="🌿"
          loadingMessage="Cargando productos..."
          emptyMessage="Aún no hay productos registrados."
          noMatchesMessage="Ningún producto coincide con la búsqueda o los filtros aplicados."
        >
          <ProductsTable
            products={list.pagination.pageItems}
            onEdit={(product) => setEditor({ mode: 'edit', product })}
            onToggleStatus={(product) => void actions.toggleStatus(product)}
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
        <ProductFormModal
          key={editingProduct?.id ?? 'new'}
          product={editingProduct}
          onClose={() => setEditor({ mode: 'closed' })}
          onSave={(request, image) => actions.save(editingProduct, request, image)}
        />
      )}

      {showImport && (
        <ImportCatalogModal
          resource="products"
          title="Carga masiva de productos"
          subtitle="Importación del catálogo agroquímico mediante Excel (.xlsx) o CSV"
          description={<>Puedes cargar productos en lote usando archivos <strong>.xlsx</strong> o <strong>.csv</strong>. La plantilla incluye las columnas requeridas (registro sanitario, toxicidad, categorías, precio) y filas de ejemplo.</>}
          templateFileName="plantilla_productos_farmagro.xlsx"
          onClose={() => setShowImport(false)}
          onImported={(count) => {
            notify(`Carga masiva completada: ${count} registros importados.`);
            list.products.reload();
          }}
        />
      )}
    </div>
  );
}
