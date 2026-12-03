import React, { useCallback, useState } from 'react';
import { FlatList, RefreshControl, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { AppButton, AppHeader, EmptyState, ErrorState, InlineAlert, LoadingState, StatusBadge } from '@/components/common';
import { COLORS, TRANSACTION_STATUS_COLORS, withAlpha } from '@/constants/colors';
import { TRANSACTION_STATUS_LABELS } from '@/constants/labels';
import { FONT_SIZE, FONT_WEIGHT, LIST_BOTTOM_PADDING, RADIUS, SHADOW, SPACING } from '@/constants/theme';
import { useConfirmReception } from '@/features/purchases/hooks/use-confirm-reception';
import { usePendingPurchases } from '@/features/purchases/hooks/use-pending-purchases';
import type { Purchase } from '@/types/purchase.types';
import { formatCurrency, formatDate } from '@/utils/format';
import { pluralize } from '@/utils/search';

const ACCENT = COLORS.warehouse;

export default function WarehouseReceivingScreen() {
  const [expandedId, setExpandedId] = useState<number | null>(null);
  const { data: purchases, loading, error, refreshing, refetch, refresh } = usePendingPurchases();
  const reloadAfterConfirmation = useCallback(() => {
    setExpandedId(null);
    refetch();
  }, [refetch]);
  const reception = useConfirmReception(reloadAfterConfirmation);

  const renderPurchase = ({ item }: { item: Purchase }) => {
    const expanded = expandedId === item.id;
    return (
      <View style={styles.card}>
        <TouchableOpacity
          style={styles.cardHeader}
          onPress={() => setExpandedId(expanded ? null : item.id)}
          accessibilityRole="button"
          accessibilityLabel={`Orden ${item.invoiceNumber}, ${formatCurrency(item.total)}`}
          accessibilityHint={expanded ? 'Oculta los ítems' : 'Muestra los ítems a recibir'}
          accessibilityState={{ expanded }}
        >
          <View style={styles.icon}>
            <Ionicons name="document-text-outline" size={20} color={ACCENT} />
          </View>
          <View style={styles.info}>
            <Text style={styles.title}>{item.invoiceNumber}</Text>
            <Text style={styles.subtitle}>Proveedor: {item.supplierId}</Text>
            <Text style={styles.subtitle}>Entrega esperada: {formatDate(item.expectedDeliveryDate)}</Text>
          </View>
          <View style={styles.right}>
            <StatusBadge label={TRANSACTION_STATUS_LABELS[item.status]} color={TRANSACTION_STATUS_COLORS[item.status]} size="sm" />
            <Text style={styles.total}>{formatCurrency(item.total)}</Text>
          </View>
        </TouchableOpacity>

        {expanded ? (
          <View style={styles.detail}>
            <Text style={styles.detailTitle}>Ítems a recibir</Text>
            {item.details.length === 0 ? <Text style={styles.subtitle}>Sin detalle de ítems</Text> : null}
            {item.details.map((detail) => (
              <View key={`${detail.presentationId}-${detail.batchId}`} style={styles.detailRow}>
                <Text style={styles.detailProduct} numberOfLines={1}>
                  {detail.productId} · {detail.presentationId}
                </Text>
                <Text style={styles.detailQuantity}>{detail.quantity} u.</Text>
                <Text style={styles.detailPrice}>{formatCurrency(detail.unitPrice)}</Text>
              </View>
            ))}
            {item.notes ? <Text style={styles.subtitle}>Notas: {item.notes}</Text> : null}
            <AppButton
              label="Confirmar recepción"
              icon="checkmark-circle-outline"
              onPress={() => reception.requestConfirmation(item)}
              loading={reception.pending}
            />
          </View>
        ) : null}
      </View>
    );
  };

  return (
    <View style={styles.root}>
      <AppHeader title="Recepción" subtitle={pluralize(purchases.length, 'orden pendiente', 'órdenes pendientes')} />
      <InlineAlert message={reception.error} onDismiss={reception.clearError} />
      {loading ? <LoadingState message="Cargando órdenes..." color={ACCENT} /> : null}
      {!loading && error ? <ErrorState message={error} onRetry={refetch} /> : null}
      {!loading && !error ? (
        <FlatList
          data={purchases}
          keyExtractor={(purchase) => String(purchase.id)}
          renderItem={renderPurchase}
          contentContainerStyle={styles.list}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} colors={[ACCENT]} />}
          showsVerticalScrollIndicator={false}
          ListEmptyComponent={<EmptyState icon="download-outline" title="Sin órdenes pendientes" subtitle="No hay compras por recibir." />}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.background },
  list: { padding: SPACING.md, gap: SPACING.sm, paddingBottom: LIST_BOTTOM_PADDING },
  card: {
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    overflow: 'hidden',
    ...SHADOW.sm,
  },
  cardHeader: { flexDirection: 'row', alignItems: 'center', gap: SPACING.sm, padding: SPACING.md },
  icon: {
    width: 40,
    height: 40,
    borderRadius: RADIUS.md,
    backgroundColor: withAlpha(COLORS.warehouse, '18'),
    justifyContent: 'center',
    alignItems: 'center',
  },
  info: { flex: 1, gap: 2 },
  title: { fontSize: FONT_SIZE.md, fontWeight: FONT_WEIGHT.bold, color: COLORS.textPrimary },
  subtitle: { fontSize: FONT_SIZE.xs + 1, color: COLORS.textMuted },
  right: { alignItems: 'flex-end', gap: SPACING.xs },
  total: { fontSize: FONT_SIZE.md, fontWeight: FONT_WEIGHT.extrabold, color: COLORS.primary },
  detail: { borderTopWidth: 1, borderTopColor: COLORS.border, padding: SPACING.md, gap: SPACING.sm },
  detailTitle: { fontSize: FONT_SIZE.sm, fontWeight: FONT_WEIGHT.bold, color: COLORS.textSecondary },
  detailRow: { flexDirection: 'row', alignItems: 'center', gap: SPACING.sm },
  detailProduct: { flex: 1, fontSize: FONT_SIZE.sm, color: COLORS.textPrimary },
  detailQuantity: { fontSize: FONT_SIZE.sm, fontWeight: FONT_WEIGHT.bold, color: COLORS.textPrimary },
  detailPrice: { fontSize: FONT_SIZE.sm, color: COLORS.textSecondary },
});
