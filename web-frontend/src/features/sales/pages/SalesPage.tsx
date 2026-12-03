import { useState } from 'react';
import KpiCard from '../../../shared/components/KpiCard';
import ListState from '../../../shared/components/ListState';
import NoticeBanner from '../../../shared/components/NoticeBanner';
import Pagination from '../../../shared/components/Pagination';
import { useNotice } from '../../../shared/hooks/useNotice';
import { formatCount, formatCurrency } from '../../../shared/utils/format';
import { useAuthStore } from '../../auth/store/authStore';
import DeliveryFormModal from '../../deliveries/components/DeliveryFormModal';
import { useDeliveryActions } from '../../deliveries/hooks/useDeliveryActions';
import NewSaleModal from '../components/NewSaleModal';
import EditSaleModal from '../components/EditSaleModal';
import SaleDetailModal from '../components/SaleDetailModal';
import SaleFiltersPanel from '../components/SaleFiltersPanel';
import SalesTable from '../components/SalesTable';
import { useSaleActions } from '../hooks/useSaleActions';
import { useSalesList } from '../hooks/useSalesList';
import type { Sale } from '../types/sale.types';
import styles from '../../../shared/styles/AdminPage.module.css';
import detailStyles from '../../../shared/styles/RecordDetail.module.css';

/** Sales screen: composes the list hook, the action hook and the visual parts. */
export default function SalesPage() {
  const user = useAuthStore((state) => state.user);
  const [selectedSale, setSelectedSale] = useState<Sale | null>(null);
  const [editingSale, setEditingSale] = useState<Sale | null>(null);
  const [deliverySale, setDeliverySale] = useState<Sale | null>(null);
  const [showCreate, setShowCreate] = useState(false);
  const { notice, notify, dismiss } = useNotice();
  const list = useSalesList();
  const actions = useSaleActions({ notify, onChanged: list.sales.reload });
  const deliveryActions = useDeliveryActions({ notify, onChanged: list.sales.reload });

  return (
    <div className={styles.page}>
      <div className={styles.pageHeader}>
        <div>
          <h1 className={styles.pageTitle}>Ventas</h1>
          <p className={styles.pageSubtitle}>
            {formatCount(list.filteredSales.length, 'registro', 'registros')} · Historial de ventas
          </p>
        </div>
        <button type="button" className={styles.btnSuccess} onClick={() => setShowCreate(true)} disabled={!user}>
          + Nueva venta (mostrador / canal)
        </button>
      </div>

      <NoticeBanner notice={notice} onDismiss={dismiss} />

      <div className={detailStyles.kpiRow}>
        <KpiCard label="Ingresos cobrados" value={formatCurrency(list.kpis.paidAmount)} color="#16a34a" />
        <KpiCard label="Por cobrar" value={formatCurrency(list.kpis.pendingAmount)} color="#ca8a04" />
        <KpiCard label="Ventas anuladas" value={list.kpis.cancelledCount} color="#dc2626" />
        <KpiCard label="Total registros" value={list.kpis.totalCount} />
      </div>

      <SaleFiltersPanel filters={list.filters} activeCount={list.activeFilterCount}
        onChange={list.updateFilter} onClear={list.clearFilters} />

      <div className={styles.tableWrapper}>
        <ListState
          status={list.sales.status}
          error={list.sales.error}
          totalCount={list.sales.data.length}
          visibleCount={list.filteredSales.length}
          onRetry={list.sales.reload}
          onClearFilters={list.clearFilters}
          icon="🛒"
          loadingMessage="Cargando ventas..."
          emptyMessage="Aún no hay ventas registradas con este estado."
          noMatchesMessage="Ninguna venta coincide con la búsqueda o los filtros aplicados."
        >
          <SalesTable
            sales={list.pagination.pageItems}
            onView={setSelectedSale}
            onEdit={setEditingSale}
            onPay={(sale) => void actions.pay(sale)}
            onCancel={(sale) => void actions.cancel(sale)}
            onRestore={(sale) => void actions.restore(sale)}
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

      {selectedSale && (
        <SaleDetailModal
          sale={selectedSale}
          onClose={() => setSelectedSale(null)}
          onCancel={(sale) => void actions.cancel(sale)}
          onRestore={(sale) => void actions.restore(sale)}
          onPay={(sale) => void actions.pay(sale)}
          onScheduleDelivery={setDeliverySale}
        />
      )}

      {deliverySale && (
        <DeliveryFormModal key={deliverySale.idSale} delivery={null} saleId={deliverySale.idSale}
          onClose={() => setDeliverySale(null)} onSave={deliveryActions.create} />
      )}

      {editingSale && (
        <EditSaleModal key={editingSale.idSale} sale={editingSale} onClose={() => setEditingSale(null)} onSave={actions.update} />
      )}

      {showCreate && user && (
        <NewSaleModal sellerId={user.id} onClose={() => setShowCreate(false)} onCreate={actions.create} />
      )}
    </div>
  );
}
