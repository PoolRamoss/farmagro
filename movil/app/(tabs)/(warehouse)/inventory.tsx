import React, { useMemo, useState } from 'react';
import { FlatList, RefreshControl, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { AppHeader, EmptyState, ErrorState, LoadingState, SearchBar, StatusBadge } from '@/components/common';
import { COLORS, withAlpha } from '@/constants/colors';
import { FONT_SIZE, FONT_WEIGHT, LIST_BOTTOM_PADDING, RADIUS, SHADOW, SPACING } from '@/constants/theme';
import { useProducts } from '@/features/products/hooks/use-products';
import { getExpiryColor, getStockColor } from '@/features/products/utils/inventory-alerts';
import { getTotalStock } from '@/services/mappers/product.mapper';
import type { Product } from '@/types/product.types';
import { daysUntil } from '@/utils/date';
import { formatCurrency, formatDate } from '@/utils/format';
import { matchesQuery, pluralize } from '@/utils/search';

const ACCENT = COLORS.warehouse;

const EXPIRY_LEGEND = [
  { label: 'Más de 60 días', color: COLORS.success },
  { label: '30 a 60 días', color: COLORS.caution },
  { label: '15 a 30 días', color: COLORS.warning },
  { label: 'Menos de 15 días o vencido', color: COLORS.error },
];

export default function WarehouseInventoryScreen() {
  const [now] = useState(() => new Date());
  const [search, setSearch] = useState('');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const { data: products, loading, error, refreshing, refetch, refresh } = useProducts('active');

  const visibleProducts = useMemo(
    () => products.filter((product) => matchesQuery(search, [product.name, product.brand])),
    [products, search],
  );

  const renderProduct = ({ item }: { item: Product }) => {
    const stock = getTotalStock(item);
    const stockColor = getStockColor(stock);
    const expanded = expandedId === item.id;
    return (
      <View style={styles.card}>
        <TouchableOpacity
          style={styles.cardHeader}
          onPress={() => setExpandedId(expanded ? null : item.id)}
          accessibilityRole="button"
          accessibilityLabel={`${item.name}, ${stock} unidades`}
          accessibilityHint={expanded ? 'Oculta presentaciones y lotes' : 'Muestra presentaciones y lotes'}
          accessibilityState={{ expanded }}
        >
          <View style={styles.productIcon}>
            <Ionicons name="cube-outline" size={20} color={ACCENT} />
          </View>
          <View style={styles.productInfo}>
            <Text style={styles.productName} numberOfLines={1}>
              {item.name}
            </Text>
            <Text style={styles.productSubtitle}>
              {item.brand ?? '—'} · {pluralize(item.presentations.length, 'presentación', 'presentaciones')}
            </Text>
          </View>
          <StatusBadge label={`${stock} u.`} color={stockColor} size="sm" />
          <Ionicons name={expanded ? 'chevron-up' : 'chevron-down'} size={16} color={COLORS.textMuted} />
        </TouchableOpacity>

        {expanded
          ? item.presentations.map((presentation) => (
              <View key={presentation.id} style={styles.presentation}>
                <View style={styles.presentationHeader}>
                  <Ionicons name="layers-outline" size={13} color={COLORS.textMuted} />
                  <Text style={styles.presentationName}>{presentation.label}</Text>
                  <Text style={styles.presentationPrice}>{formatCurrency(presentation.salePrice)}</Text>
                </View>
                {presentation.batches.length === 0 ? <Text style={styles.noBatches}>Sin lotes registrados</Text> : null}
                {presentation.batches.map((batch) => {
                  const days = batch.expirationDate ? daysUntil(batch.expirationDate, now) : null;
                  const color = getExpiryColor(days);
                  return (
                    <View key={batch.id} style={styles.batchRow}>
                      <View style={styles.batchInfo}>
                        <Text style={styles.batchNumber}>Lote {batch.batchNumber}</Text>
                        <Text style={[styles.batchExpiry, { color }]}>
                          Vence: {formatDate(batch.expirationDate)}
                          {days !== null ? ` (${days <= 0 ? 'vencido' : `${days} d`})` : ''}
                        </Text>
                      </View>
                      <Text style={styles.batchStock}>{batch.stock} u.</Text>
                    </View>
                  );
                })}
              </View>
            ))
          : null}
      </View>
    );
  };

  return (
    <View style={styles.root}>
      <AppHeader title="Inventario" subtitle={pluralize(visibleProducts.length, 'producto', 'productos')} />
      <SearchBar value={search} onChangeText={setSearch} placeholder="Buscar producto o marca" />
      <View style={styles.legend} accessibilityLabel="Leyenda de vencimiento">
        {EXPIRY_LEGEND.map((entry) => (
          <View key={entry.label} style={styles.legendItem}>
            <View style={[styles.legendDot, { backgroundColor: entry.color }]} />
            <Text style={styles.legendText}>{entry.label}</Text>
          </View>
        ))}
      </View>
      {loading ? <LoadingState message="Cargando inventario..." color={ACCENT} /> : null}
      {!loading && error ? <ErrorState message={error} onRetry={refetch} /> : null}
      {!loading && !error ? (
        <FlatList
          data={visibleProducts}
          keyExtractor={(product) => product.id}
          renderItem={renderProduct}
          contentContainerStyle={styles.list}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} colors={[ACCENT]} />}
          showsVerticalScrollIndicator={false}
          ListEmptyComponent={<EmptyState icon="cube-outline" title="Sin productos" subtitle="No hay productos que coincidan." />}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.background },
  legend: { flexDirection: 'row', flexWrap: 'wrap', gap: SPACING.sm, paddingHorizontal: SPACING.md },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: SPACING.xs },
  legendDot: { width: 8, height: 8, borderRadius: 4 },
  legendText: { fontSize: FONT_SIZE.xs, color: COLORS.textSecondary },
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
  productIcon: {
    width: 40,
    height: 40,
    borderRadius: RADIUS.md,
    backgroundColor: withAlpha(COLORS.warehouse, '18'),
    justifyContent: 'center',
    alignItems: 'center',
  },
  productInfo: { flex: 1 },
  productName: { fontSize: FONT_SIZE.md, fontWeight: FONT_WEIGHT.bold, color: COLORS.textPrimary },
  productSubtitle: { fontSize: FONT_SIZE.xs + 1, color: COLORS.textMuted },
  presentation: { borderTopWidth: 1, borderTopColor: COLORS.border, padding: SPACING.md, gap: SPACING.xs },
  presentationHeader: { flexDirection: 'row', alignItems: 'center', gap: SPACING.xs },
  presentationName: { flex: 1, fontSize: FONT_SIZE.sm, fontWeight: FONT_WEIGHT.bold, color: COLORS.textPrimary },
  presentationPrice: { fontSize: FONT_SIZE.sm, fontWeight: FONT_WEIGHT.bold, color: COLORS.primary },
  noBatches: { fontSize: FONT_SIZE.sm, color: COLORS.textMuted },
  batchRow: { flexDirection: 'row', alignItems: 'center', gap: SPACING.sm, paddingLeft: SPACING.md },
  batchInfo: { flex: 1 },
  batchNumber: { fontSize: FONT_SIZE.sm, color: COLORS.textPrimary },
  batchExpiry: { fontSize: FONT_SIZE.xs + 1, fontWeight: FONT_WEIGHT.semibold },
  batchStock: { fontSize: FONT_SIZE.sm, fontWeight: FONT_WEIGHT.bold, color: COLORS.textPrimary },
});
