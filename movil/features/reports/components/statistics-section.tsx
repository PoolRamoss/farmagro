import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { UNSPECIFIED_KEY, type CategoryStat, type SalesStatistics } from '../report.types';
import { UNAVAILABLE_LABEL } from './kpi-grid';
import { InfoCard } from '@/components/common';
import { COLORS } from '@/constants/colors';
import { PAYMENT_METHOD_LABELS, SALES_CHANNEL_LABELS, TRANSACTION_STATUS_LABELS } from '@/constants/labels';
import { FONT_SIZE, FONT_WEIGHT, SPACING } from '@/constants/theme';
import { formatCurrency } from '@/utils/format';
import { pluralize } from '@/utils/search';

const UNSPECIFIED_LABEL = 'Sin especificar';

function labelFrom(labels: Record<string, string>) {
  return (key: string) => (key === UNSPECIFIED_KEY ? UNSPECIFIED_LABEL : (labels[key] ?? key));
}

function StatRow({ label, value, detail }: { label: string; value: string; detail?: string }) {
  return (
    <View style={styles.row} accessible accessibilityLabel={`${label}: ${value}${detail ? `, ${detail}` : ''}`}>
      <Text style={styles.label} numberOfLines={1}>
        {label}
      </Text>
      <Text style={styles.value}>{value}</Text>
      {detail ? <Text style={styles.detail}>{detail}</Text> : null}
    </View>
  );
}

function CategoryList({ title, stats, labels }: { title: string; stats: CategoryStat[]; labels: Record<string, string> }) {
  const toLabel = labelFrom(labels);
  return (
    <InfoCard title={title}>
      {stats.length === 0 ? (
        <Text style={styles.empty}>Sin datos.</Text>
      ) : (
        stats.map((stat) => (
          <StatRow key={stat.key} label={toLabel(stat.key)} value={pluralize(stat.count, 'venta', 'ventas')} detail={formatCurrency(stat.amount)} />
        ))
      )}
    </InfoCard>
  );
}

interface StatisticsSectionProps {
  /** `null` when the sales request failed. */
  statistics: SalesStatistics | null;
}

export function StatisticsSection({ statistics }: StatisticsSectionProps) {
  return (
    <View style={styles.container}>
      <Text style={styles.heading} accessibilityRole="header">
        Estadísticas
      </Text>
      {statistics === null ? (
        <InfoCard title="Estadísticas de ventas">
          <Text style={styles.empty} accessibilityRole="alert">
            {UNAVAILABLE_LABEL}: no se pudieron cargar las ventas.
          </Text>
        </InfoCard>
      ) : (
        <>
          <InfoCard title="Ticket promedio (ventas pagadas)">
            <StatRow label="Promedio por venta" value={formatCurrency(statistics.averageTicket)} />
          </InfoCard>
          <CategoryList title="Ventas por estado" stats={statistics.byStatus} labels={TRANSACTION_STATUS_LABELS} />
          <CategoryList title="Ventas por método de pago" stats={statistics.byPaymentMethod} labels={PAYMENT_METHOD_LABELS} />
          <CategoryList title="Ventas por canal" stats={statistics.byChannel} labels={SALES_CHANNEL_LABELS} />
          <InfoCard title="Productos más vendidos (unidades)">
            {statistics.topProducts === null ? (
              <Text style={styles.empty} accessibilityRole="alert">
                {UNAVAILABLE_LABEL}: no se pudo cargar el catálogo de productos.
              </Text>
            ) : statistics.topProducts.length === 0 ? (
              <Text style={styles.empty}>Sin datos de detalle de venta.</Text>
            ) : (
              statistics.topProducts.map((product) => (
                <StatRow key={product.productId} label={product.name} value={pluralize(product.quantity, 'unidad', 'unidades')} />
              ))
            )}
          </InfoCard>
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: SPACING.sm },
  heading: { fontSize: FONT_SIZE.lg, fontWeight: FONT_WEIGHT.bold, color: COLORS.textPrimary, marginTop: SPACING.sm },
  row: { flexDirection: 'row', alignItems: 'center', gap: SPACING.sm, paddingVertical: 2 },
  label: { flex: 1, fontSize: FONT_SIZE.sm, color: COLORS.textSecondary },
  value: { fontSize: FONT_SIZE.sm, fontWeight: FONT_WEIGHT.bold, color: COLORS.textPrimary },
  detail: { fontSize: FONT_SIZE.xs, color: COLORS.textMuted, minWidth: 70, textAlign: 'right' },
  empty: { fontSize: FONT_SIZE.sm, color: COLORS.textMuted },
});
