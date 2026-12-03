import React, { useMemo, useState } from 'react';
import { ActivityIndicator, FlatList, RefreshControl, StyleSheet, Text, View } from 'react-native';
import {
  AppHeader,
  ChipGroup,
  EmptyState,
  ErrorState,
  LoadingState,
  StatusBadge,
  type ChipOption,
} from '@/components/common';
import { COLORS, DELIVERY_STATUS_COLORS, TRANSACTION_STATUS_COLORS } from '@/constants/colors';
import { DELIVERY_STATUS_LABELS, DELIVERY_TYPE_LABELS, TRANSACTION_STATUS_LABELS } from '@/constants/labels';
import { FONT_SIZE, FONT_WEIGHT, LIST_BOTTOM_PADDING, SPACING } from '@/constants/theme';
import { useSaleDeliveries } from '@/features/deliveries/hooks/use-deliveries';
import { SaleCard } from '@/features/sales/components/sale-card';
import { useCustomerSales, type SaleFilter } from '@/features/sales/hooks/use-sales';
import { useAuthStore } from '@/store/auth.store';
import { TRANSACTION_STATUSES, type Sale } from '@/types/sale.types';
import { formatCurrency } from '@/utils/format';
import { pluralize } from '@/utils/search';

const STATUS_OPTIONS: ChipOption<SaleFilter>[] = [
  { value: 'all', label: 'Todos' },
  ...TRANSACTION_STATUSES.map((status) => ({
    value: status,
    label: TRANSACTION_STATUS_LABELS[status],
    color: TRANSACTION_STATUS_COLORS[status],
  })),
];

export default function CustomerOrdersScreen() {
  const customerId = useAuthStore((state) => state.userId);
  const [statusFilter, setStatusFilter] = useState<SaleFilter>('all');
  const [expandedSaleId, setExpandedSaleId] = useState<number | null>(null);
  const { data: sales, loading, error, refreshing, refetch, refresh } = useCustomerSales(customerId);

  const visibleSales = useMemo(
    () => (statusFilter === 'all' ? sales : sales.filter((sale) => sale.status === statusFilter)),
    [sales, statusFilter],
  );

  const toggleExpanded = (sale: Sale) => setExpandedSaleId((current) => (current === sale.id ? null : sale.id));

  return (
    <View style={styles.root}>
      <AppHeader title="Mis pedidos" subtitle={pluralize(visibleSales.length, 'pedido', 'pedidos')} />
      <View style={styles.filters}>
        <ChipGroup label="Filtrar pedidos por estado" options={STATUS_OPTIONS} value={statusFilter} onChange={setStatusFilter} scrollable />
      </View>
      {loading ? <LoadingState message="Cargando pedidos..." /> : null}
      {!loading && error ? <ErrorState message={error} onRetry={refetch} /> : null}
      {!loading && !error ? (
        <FlatList
          data={visibleSales}
          keyExtractor={(sale) => String(sale.id)}
          renderItem={({ item }) => (
            <SaleCard sale={item} expanded={expandedSaleId === item.id} onToggleExpanded={toggleExpanded}>
              <OrderDetail sale={item} />
            </SaleCard>
          )}
          contentContainerStyle={styles.list}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} colors={[COLORS.primary]} />}
          showsVerticalScrollIndicator={false}
          ListEmptyComponent={<EmptyState icon="receipt-outline" title="Sin pedidos" subtitle="Tus compras aparecerán aquí." />}
        />
      ) : null}
    </View>
  );
}

/** Mounted only while the order is expanded, so its delivery request is cancelled when it collapses. */
function OrderDetail({ sale }: { sale: Sale }) {
  const { data: deliveries, loading, error, refetch } = useSaleDeliveries(sale.id);

  return (
    <View style={styles.detail}>
      <DetailRow label="Subtotal" value={formatCurrency(sale.subtotal)} />
      <DetailRow label="Descuento" value={sale.discount > 0 ? formatCurrency(sale.discount) : 'Sin descuento'} />
      <DetailRow label="IGV" value={formatCurrency(sale.igv)} />
      {sale.notes ? <DetailRow label="Notas" value={sale.notes} /> : null}
      <Text style={styles.detailTitle}>Estado de entrega</Text>
      {loading ? <ActivityIndicator color={COLORS.primary} accessibilityLabel="Cargando entrega" /> : null}
      {!loading && error ? <ErrorState message={error} onRetry={refetch} /> : null}
      {!loading && !error && deliveries.length === 0 ? <Text style={styles.muted}>Este pedido no tiene entrega programada.</Text> : null}
      {!loading && !error
        ? deliveries.map((delivery) => (
            <View key={delivery.id} style={styles.deliveryRow}>
              <Text style={styles.deliveryType}>{DELIVERY_TYPE_LABELS[delivery.deliveryType]}</Text>
              <StatusBadge label={DELIVERY_STATUS_LABELS[delivery.status]} color={DELIVERY_STATUS_COLORS[delivery.status]} size="sm" />
            </View>
          ))
        : null}
    </View>
  );
}

function DetailRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.detailRow}>
      <Text style={styles.detailLabel}>{label}</Text>
      <Text style={styles.detailValue}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.background },
  filters: { paddingHorizontal: SPACING.md },
  list: { padding: SPACING.md, gap: SPACING.sm, paddingBottom: LIST_BOTTOM_PADDING },
  detail: { borderTopWidth: 1, borderTopColor: COLORS.border, padding: SPACING.md, gap: SPACING.xs },
  detailRow: { flexDirection: 'row', justifyContent: 'space-between', gap: SPACING.sm },
  detailLabel: { fontSize: FONT_SIZE.sm, color: COLORS.textMuted },
  detailValue: { flexShrink: 1, fontSize: FONT_SIZE.sm, color: COLORS.textPrimary, fontWeight: FONT_WEIGHT.semibold, textAlign: 'right' },
  detailTitle: { fontSize: FONT_SIZE.sm, fontWeight: FONT_WEIGHT.bold, color: COLORS.textSecondary, marginTop: SPACING.sm },
  muted: { fontSize: FONT_SIZE.sm, color: COLORS.textMuted },
  deliveryRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  deliveryType: { fontSize: FONT_SIZE.sm, color: COLORS.textPrimary },
});
