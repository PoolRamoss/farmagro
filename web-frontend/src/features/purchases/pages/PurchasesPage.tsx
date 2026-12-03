import { useState } from 'react';
import KpiCard from '../../../shared/components/KpiCard';
import ListState from '../../../shared/components/ListState';
import NoticeBanner from '../../../shared/components/NoticeBanner';
import Pagination from '../../../shared/components/Pagination';
import { useNotice } from '../../../shared/hooks/useNotice';
import { formatCount, formatCurrency } from '../../../shared/utils/format';
import { useAuthStore } from '../../auth/store/authStore';
import EditPurchaseModal from '../components/EditPurchaseModal';
import NewPurchaseModal from '../components/NewPurchaseModal';
import PurchaseDetailModal from '../components/PurchaseDetailModal';
import PurchaseFiltersPanel from '../components/PurchaseFiltersPanel';
import PurchasesTable from '../components/PurchasesTable';
import { usePurchaseActions } from '../hooks/usePurchaseActions';
import { usePurchasesList } from '../hooks/usePurchasesList';
import type { Purchase } from '../types/purchase.types';
import styles from '../../../shared/styles/AdminPage.module.css';
import detailStyles from '../../../shared/styles/RecordDetail.module.css';

/** Purchases screen: composes the list hook, the action hook and the visual parts. */
export default function PurchasesPage() {
  const user = useAuthStore((state) => state.user);
  const [selectedPurchase, setSelectedPurchase] = useState<Purchase | null>(null);
  const [editingPurchase, setEditingPurchase] = useState<Purchase | null>(null);
  const [showCreate, setShowCreate] = useState(false);
  const { notice, notify, dismiss } = useNotice();
  const list = usePurchasesList();
  const actions = usePurchaseActions({ notify, onChanged: list.purchases.reload });

  return (
    <div className={styles.page}>
      <div className={styles.pageHeader}>
        <div>
          <h1 className={styles.pageTitle}>Compras</h1>
          <p className={styles.pageSubtitle}>
            {formatCount(list.filteredPurchases.length, 'orden', 'órdenes')} · Órdenes de compra a proveedores
          </p>
        </div>
        <button type="button" className={styles.btnPrimary} onClick={() => setShowCreate(true)} disabled={!user}>
          + Nueva compra
        </button>
      </div>

      <NoticeBanner notice={notice} onDismiss={dismiss} />

      <div className={detailStyles.kpiRow}>
        <KpiCard label="Total pagado" value={formatCurrency(list.kpis.paidAmount)} color="#16a34a" />
        <KpiCard label="Por pagar" value={formatCurrency(list.kpis.pendingAmount)} color="#ca8a04" />
        <KpiCard label="Anuladas" value={list.kpis.cancelledCount} color="#dc2626" />
        <KpiCard label="Total órdenes" value={list.kpis.totalCount} />
      </div>

      <PurchaseFiltersPanel filters={list.filters} activeCount={list.activeFilterCount}
        supplierOptions={list.supplierOptions} onChange={list.updateFilter} onClear={list.clearFilters} />

      <div className={styles.tableWrapper}>
        <ListState
          status={list.purchases.status}
          error={list.purchases.error}
          totalCount={list.purchases.data.length}
          visibleCount={list.filteredPurchases.length}
          onRetry={list.purchases.reload}
          onClearFilters={list.clearFilters}
          icon="📦"
          loadingMessage="Cargando compras..."
          emptyMessage="Aún no hay órdenes de compra con este estado."
          noMatchesMessage="Ninguna compra coincide con la búsqueda o los filtros aplicados."
        >
          <PurchasesTable
            purchases={list.pagination.pageItems}
            getSupplierName={list.getSupplierName}
            onView={setSelectedPurchase}
            onEdit={setEditingPurchase}
            onCancel={(purchase) => void actions.cancel(purchase)}
            onRestore={(purchase) => void actions.restore(purchase)}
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

      {selectedPurchase && (
        <PurchaseDetailModal
          purchase={selectedPurchase}
          supplierName={list.getSupplierName(selectedPurchase.mongoIdSupplier)}
          onClose={() => setSelectedPurchase(null)}
        />
      )}
      {editingPurchase && (
        <EditPurchaseModal key={editingPurchase.idPurchase} purchase={editingPurchase}
          onClose={() => setEditingPurchase(null)} onSave={actions.update} />
      )}
      {showCreate && user && (
        <NewPurchaseModal userId={user.id} onClose={() => setShowCreate(false)} onCreate={actions.create} />
      )}
    </div>
  );
}
