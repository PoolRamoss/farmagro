import { useState } from 'react';
import KpiCard from '../../../shared/components/KpiCard';
import ListState from '../../../shared/components/ListState';
import NoticeBanner from '../../../shared/components/NoticeBanner';
import Pagination from '../../../shared/components/Pagination';
import { useNotice } from '../../../shared/hooks/useNotice';
import { formatCount } from '../../../shared/utils/format';
import DeliveriesTable from '../components/DeliveriesTable';
import DeliveryDetailModal from '../components/DeliveryDetailModal';
import DeliveryFormModal from '../components/DeliveryFormModal';
import DeliveryFiltersPanel from '../components/DeliveryFiltersPanel';
import { DELIVERY_STATUS_CONFIG } from '../constants/deliveryOptions';
import { useDeliveriesList } from '../hooks/useDeliveriesList';
import { useDeliveryActions } from '../hooks/useDeliveryActions';
import type { Delivery } from '../types/delivery.types';
import styles from '../../../shared/styles/AdminPage.module.css';
import detailStyles from '../../../shared/styles/RecordDetail.module.css';

/** Deliveries screen: composes the list hook, the action hook and the visual parts. */
export default function DeliveriesPage() {
  const [selectedDelivery, setSelectedDelivery] = useState<Delivery | null>(null);
  const [editingDelivery, setEditingDelivery] = useState<Delivery | null>(null);
  const [showCreate, setShowCreate] = useState(false);
  const { notice, notify, dismiss } = useNotice();
  const list = useDeliveriesList();
  const actions = useDeliveryActions({ notify, onChanged: list.deliveries.reload });

  return (
    <div className={styles.page}>
      <div className={styles.pageHeader}>
        <div>
          <h1 className={styles.pageTitle}>Entregas</h1>
          <p className={styles.pageSubtitle}>
            {formatCount(list.filteredDeliveries.length, 'entrega', 'entregas')} · Logística y despachos
          </p>
        </div>
        <button type="button" className={styles.btnSuccess} onClick={() => setShowCreate(true)}>
          + Programar entrega
        </button>
      </div>

      <NoticeBanner notice={notice} onDismiss={dismiss} />

      <div className={detailStyles.kpiRow}>
        <KpiCard label="Entregados" value={list.countByStatus.DELIVERED} color={DELIVERY_STATUS_CONFIG.DELIVERED.color} />
        <KpiCard label="En camino" value={list.countByStatus.ON_THE_WAY} color={DELIVERY_STATUS_CONFIG.ON_THE_WAY.color} />
        <KpiCard label="Pendientes" value={list.countByStatus.PENDING} color={DELIVERY_STATUS_CONFIG.PENDING.color} />
        <KpiCard label="Anulados" value={list.countByStatus.CANCELLED} color={DELIVERY_STATUS_CONFIG.CANCELLED.color} />
      </div>

      <DeliveryFiltersPanel filters={list.filters} activeCount={list.activeFilterCount}
        onChange={list.updateFilter} onClear={list.clearFilters} />

      <div className={styles.tableWrapper}>
        <ListState
          status={list.deliveries.status}
          error={list.deliveries.error}
          totalCount={list.deliveries.data.length}
          visibleCount={list.filteredDeliveries.length}
          onRetry={list.deliveries.reload}
          onClearFilters={list.clearFilters}
          icon="🚚"
          loadingMessage="Cargando entregas..."
          emptyMessage="Aún no hay entregas registradas con este estado."
          noMatchesMessage="Ninguna entrega coincide con la búsqueda o los filtros aplicados."
        >
          <DeliveriesTable
            deliveries={list.pagination.pageItems}
            onView={setSelectedDelivery}
            onEdit={setEditingDelivery}
            onAdvance={(delivery, status) => void actions.advance(delivery, status)}
            onCancel={(delivery) => void actions.cancel(delivery)}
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

      {selectedDelivery && (
        <DeliveryDetailModal
          delivery={selectedDelivery}
          onClose={() => setSelectedDelivery(null)}
          onAdvance={(delivery, status) => void actions.advance(delivery, status)}
          onCancel={(delivery) => void actions.cancel(delivery)}
          onRestore={(delivery) => void actions.restore(delivery)}
        />
      )}

      {editingDelivery && (
        <DeliveryFormModal key={editingDelivery.idDelivery} delivery={editingDelivery}
          onClose={() => setEditingDelivery(null)}
          onSave={(request) => actions.update(editingDelivery, request)} />
      )}

      {showCreate && (
        <DeliveryFormModal delivery={null} onClose={() => setShowCreate(false)} onSave={actions.create} />
      )}
    </div>
  );
}
