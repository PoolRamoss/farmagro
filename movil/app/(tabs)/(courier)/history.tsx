import React, { useMemo } from 'react';
import { FlatList, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { AppHeader, EmptyState, ErrorState, LoadingState, StatusBadge, SummaryCard } from '@/components/common';
import { COLORS, DELIVERY_STATUS_COLORS } from '@/constants/colors';
import { DELIVERY_STATUS_LABELS, DELIVERY_TYPE_LABELS } from '@/constants/labels';
import { FONT_SIZE, FONT_WEIGHT, LIST_BOTTOM_PADDING, RADIUS, SHADOW, SPACING } from '@/constants/theme';
import { useDeliveriesByStatus } from '@/features/deliveries/hooks/use-deliveries';
import type { Delivery, DeliveryStatus } from '@/types/delivery.types';
import { formatDate } from '@/utils/format';
import { pluralize } from '@/utils/search';

const ACCENT = COLORS.courier;
const CLOSED_STATUSES: readonly DeliveryStatus[] = ['DELIVERED', 'CANCELLED'];

const sortKey = (delivery: Delivery): string => delivery.actualDate ?? delivery.scheduledDate;

export default function CourierHistoryScreen() {
  const { data: deliveries, loading, error, refreshing, refetch, refresh } = useDeliveriesByStatus(CLOSED_STATUSES);

  const sortedDeliveries = useMemo(
    () => [...deliveries].sort((first, second) => sortKey(second).localeCompare(sortKey(first))),
    [deliveries],
  );
  const deliveredCount = useMemo(() => deliveries.filter((delivery) => delivery.status === 'DELIVERED').length, [deliveries]);

  const renderDelivery = ({ item }: { item: Delivery }) => {
    const color = DELIVERY_STATUS_COLORS[item.status];
    return (
      <View style={[styles.card, { borderLeftColor: color }]}>
        <View style={styles.topRow}>
          <Text style={styles.title}>Entrega #{item.id}</Text>
          <StatusBadge label={DELIVERY_STATUS_LABELS[item.status]} color={color} size="sm" />
        </View>
        <Text style={styles.subtitle}>
          {DELIVERY_TYPE_LABELS[item.deliveryType]} · Venta #{item.saleId}
        </Text>
        {item.deliveryAddress ? (
          <Text style={styles.subtitle} numberOfLines={1}>
            {item.deliveryAddress}
          </Text>
        ) : null}
        <Text style={styles.dates}>
          Programada: {formatDate(item.scheduledDate)}
          {item.actualDate ? ` · Realizada: ${formatDate(item.actualDate)}` : ''}
        </Text>
      </View>
    );
  };

  return (
    <View style={styles.root}>
      <AppHeader title="Historial" subtitle={pluralize(deliveries.length, 'entrega', 'entregas')} />
      <View style={styles.summary}>
        <SummaryCard icon="checkmark-circle" color={COLORS.success} label="Entregadas" value={String(deliveredCount)} />
        <SummaryCard icon="close-circle" color={COLORS.error} label="Anuladas" value={String(deliveries.length - deliveredCount)} />
      </View>
      {loading ? <LoadingState message="Cargando historial..." color={ACCENT} /> : null}
      {!loading && error ? <ErrorState message={error} onRetry={refetch} /> : null}
      {!loading && !error ? (
        <FlatList
          data={sortedDeliveries}
          keyExtractor={(delivery) => String(delivery.id)}
          renderItem={renderDelivery}
          contentContainerStyle={styles.list}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} colors={[ACCENT]} />}
          showsVerticalScrollIndicator={false}
          ListEmptyComponent={<EmptyState icon="time-outline" title="Sin historial" subtitle="Tus entregas completadas aparecerán aquí." />}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.background },
  summary: { flexDirection: 'row', flexWrap: 'wrap', gap: SPACING.sm, padding: SPACING.md },
  list: { padding: SPACING.md, gap: SPACING.sm, paddingBottom: LIST_BOTTOM_PADDING },
  card: {
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderLeftWidth: 4,
    borderColor: COLORS.border,
    padding: SPACING.md,
    gap: 2,
    ...SHADOW.sm,
  },
  topRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  title: { fontSize: FONT_SIZE.md, fontWeight: FONT_WEIGHT.bold, color: COLORS.textPrimary },
  subtitle: { fontSize: FONT_SIZE.sm, color: COLORS.textMuted },
  dates: { fontSize: FONT_SIZE.xs + 1, color: COLORS.textSecondary, marginTop: SPACING.xs },
});
