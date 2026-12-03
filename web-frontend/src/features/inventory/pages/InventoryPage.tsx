import KpiCard from '../../../shared/components/KpiCard';
import ListState from '../../../shared/components/ListState';
import Pagination from '../../../shared/components/Pagination';
import { formatCount, formatCurrency } from '../../../shared/utils/format';
import InventoryFiltersPanel from '../components/InventoryFiltersPanel';
import MovementsTable from '../components/MovementsTable';
import { useInventoryList } from '../hooks/useInventoryList';
import styles from '../../../shared/styles/AdminPage.module.css';
import detailStyles from '../../../shared/styles/RecordDetail.module.css';

/** Inventory screen: composes the movements hook with KPIs, filters and the table. */
export default function InventoryPage() {
  const list = useInventoryList();

  return (
    <div className={styles.page}>
      <div className={styles.pageHeader}>
        <div>
          <h1 className={styles.pageTitle}>Inventario</h1>
          <p className={styles.pageSubtitle}>
            {formatCount(list.filteredMovements.length, 'movimiento', 'movimientos')} · Entradas por compras y salidas por ventas
          </p>
        </div>
        <button type="button" className={`${styles.btnSecondary} ${styles.btnSmall}`} onClick={list.movements.reload}
          disabled={list.movements.status === 'loading'}>
          Actualizar
        </button>
      </div>

      <div className={detailStyles.kpiRow}>
        <KpiCard label="Unidades ingresadas" value={list.kpis.unitsIn} color="#16a34a" />
        <KpiCard label="Unidades vendidas" value={list.kpis.unitsOut} color="#dc2626" />
        <KpiCard label="Movimientos" value={list.kpis.movements} color="#ca8a04" />
        <KpiCard label="Valor de entradas" value={formatCurrency(list.kpis.inboundValue)} />
      </div>

      <InventoryFiltersPanel filters={list.filters} activeCount={list.activeFilterCount}
        onChange={list.updateFilter} onClear={list.clearFilters} />

      <div className={styles.tableWrapper}>
        <ListState
          status={list.movements.status}
          error={list.movements.error}
          totalCount={list.movements.data.length}
          visibleCount={list.filteredMovements.length}
          onRetry={list.movements.reload}
          onClearFilters={list.clearFilters}
          icon="📋"
          loadingMessage="Cargando movimientos..."
          emptyMessage="Aún no hay compras ni ventas que hayan movido stock."
          noMatchesMessage="Ningún movimiento coincide con la búsqueda o los filtros aplicados."
        >
          <MovementsTable movements={list.pagination.pageItems} />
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
    </div>
  );
}
