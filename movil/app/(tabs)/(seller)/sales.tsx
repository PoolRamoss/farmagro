import React, { useMemo, useState } from 'react';
import { FlatList, RefreshControl, StyleSheet, View } from 'react-native';
import {
  AppHeader,
  ChipGroup,
  EmptyState,
  ErrorState,
  InlineAlert,
  LoadingState,
  SummaryCard,
  type ChipOption,
} from '@/components/common';
import { COLORS, TRANSACTION_STATUS_COLORS } from '@/constants/colors';
import { TRANSACTION_STATUS_LABELS } from '@/constants/labels';
import { LIST_BOTTOM_PADDING, SPACING } from '@/constants/theme';
import { SaleCard } from '@/features/sales/components/sale-card';
import { useSaleActions } from '@/features/sales/hooks/use-sale-actions';
import { useSellerSales, type SaleFilter } from '@/features/sales/hooks/use-sales';
import { useAuthStore } from '@/store/auth.store';
import { TRANSACTION_STATUSES } from '@/types/sale.types';
import { formatCurrency } from '@/utils/format';

const ACCENT = COLORS.seller;

const STATUS_OPTIONS: ChipOption<SaleFilter>[] = [
  { value: 'all', label: 'Todas', color: ACCENT },
  ...TRANSACTION_STATUSES.map((status) => ({
    value: status,
    label: TRANSACTION_STATUS_LABELS[status],
    color: TRANSACTION_STATUS_COLORS[status],
  })),
];

export default function SellerSalesScreen() {
  const sellerId = useAuthStore((state) => state.userId);
  const [statusFilter, setStatusFilter] = useState<SaleFilter>('all');
  const { data: sales, loading, error, refreshing, refetch, refresh } = useSellerSales(sellerId);
  const saleActions = useSaleActions(refetch);

  const visibleSales = useMemo(
    () => (statusFilter === 'all' ? sales : sales.filter((sale) => sale.status === statusFilter)),
    [sales, statusFilter],
  );
  const summary = useMemo(
    () => ({
      collected: sales.filter((sale) => sale.status === 'PAID').reduce((sum, sale) => sum + sale.total, 0),
      pending: sales.filter((sale) => sale.status === 'PENDING').length,
    }),
    [sales],
  );

  return (
    <View style={styles.root}>
      <AppHeader title="Mis ventas" />
      <View style={styles.summary}>
        <SummaryCard icon="receipt" color={ACCENT} label="Ventas" value={String(sales.length)} />
        <SummaryCard icon="cash-outline" color={COLORS.success} label="Cobrado" value={formatCurrency(summary.collected)} />
        <SummaryCard icon="time-outline" color={COLORS.warning} label="Pendientes" value={String(summary.pending)} />
      </View>
      <View style={styles.filters}>
        <ChipGroup label="Filtrar ventas por estado" options={STATUS_OPTIONS} value={statusFilter} onChange={setStatusFilter} scrollable />
      </View>
      <InlineAlert message={saleActions.error} onDismiss={saleActions.clearError} />

      {loading ? <LoadingState message="Cargando ventas..." color={ACCENT} /> : null}
      {!loading && error ? <ErrorState message={error} onRetry={refetch} /> : null}
      {!loading && !error ? (
        <FlatList
          data={visibleSales}
          keyExtractor={(sale) => String(sale.id)}
          renderItem={({ item }) => (
            <SaleCard sale={item} onAction={saleActions.requestAction} actionsDisabled={saleActions.pending} />
          )}
          contentContainerStyle={styles.list}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} colors={[ACCENT]} />}
          showsVerticalScrollIndicator={false}
          ListEmptyComponent={<EmptyState icon="receipt-outline" title="Sin ventas" subtitle="Tus ventas aparecerán aquí." />}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.background },
  summary: { flexDirection: 'row', flexWrap: 'wrap', gap: SPACING.sm, padding: SPACING.md },
  filters: { paddingHorizontal: SPACING.md },
  list: { padding: SPACING.md, gap: SPACING.sm, paddingBottom: LIST_BOTTOM_PADDING },
});
