import React, { useMemo, useState } from 'react';
import { RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { AppButton, AppHeader, ErrorState, InfoCard, InlineAlert, LoadingState, StatusBadge, SummaryCard } from '@/components/common';
import { COLORS } from '@/constants/colors';
import { FONT_SIZE, FONT_WEIGHT, LIST_BOTTOM_PADDING, SPACING } from '@/constants/theme';
import { useProducts } from '@/features/products/hooks/use-products';
import { buildExpiryAlerts, buildLowStockAlerts, getExpiryColor } from '@/features/products/utils/inventory-alerts';
import { useExpiryReminder } from '@/features/notifications/hooks/use-expiry-reminder';
import { usePendingPurchases } from '@/features/purchases/hooks/use-pending-purchases';
import { formatCurrency, formatDate } from '@/utils/format';
import { pluralize } from '@/utils/search';

const ACCENT = COLORS.warehouse;

function describeExpiry(daysRemaining: number): string {
  if (daysRemaining <= 0) return 'Vencido';
  return `Vence en ${pluralize(daysRemaining, 'día', 'días')}`;
}

export default function WarehouseAlertsScreen() {
  // Captured once per mount so the alert list stays pure between renders.
  const [now] = useState(() => new Date());
  const products = useProducts('active');
  const purchases = usePendingPurchases();
  const reminder = useExpiryReminder();

  const expiryAlerts = useMemo(() => buildExpiryAlerts(products.data, now), [products.data, now]);
  const lowStockAlerts = useMemo(() => buildLowStockAlerts(products.data), [products.data]);
  const loading = products.loading || purchases.loading;
  const error = products.error ?? purchases.error;
  const refreshing = products.refreshing || purchases.refreshing;
  const alertCount = expiryAlerts.length + lowStockAlerts.length;

  const retry = () => {
    products.refetch();
    purchases.refetch();
  };
  const refresh = () => {
    products.refresh();
    purchases.refresh();
  };

  return (
    <View style={styles.root}>
      <AppHeader title="Alertas" subtitle={pluralize(alertCount, 'alerta', 'alertas')} />
      {loading ? <LoadingState message="Revisando inventario..." color={ACCENT} /> : null}
      {!loading && error ? <ErrorState message={error} onRetry={retry} /> : null}
      {!loading && !error ? (
        <ScrollView
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} colors={[ACCENT]} />}
        >
          <View style={styles.summary}>
            <SummaryCard icon="warning" color={COLORS.error} label="Por vencer" value={String(expiryAlerts.length)} />
            <SummaryCard icon="cube" color={COLORS.warning} label="Stock bajo" value={String(lowStockAlerts.length)} />
            <SummaryCard icon="download" color={COLORS.info} label="Por recibir" value={String(purchases.data.length)} />
          </View>

          <View style={styles.reminder}>
            <Text style={styles.reminderText}>
              {reminder.enabled
                ? 'Recibirás un recordatorio diario a las 8:00 para revisar el inventario.'
                : 'Activa un recordatorio diario para revisar vencimientos y stock bajo.'}
            </Text>
            <AppButton
              label={reminder.enabled ? 'Desactivar recordatorio' : 'Activar recordatorio'}
              icon={reminder.enabled ? 'notifications-off-outline' : 'notifications-outline'}
              variant="outline"
              onPress={reminder.toggle}
              loading={reminder.pending}
            />
            <InlineAlert message={reminder.error} onDismiss={reminder.dismissError} />
          </View>

          {expiryAlerts.length > 0 ? (
            <InfoCard title="Lotes próximos a vencer">
              {expiryAlerts.map((alert) => {
                const color = getExpiryColor(alert.daysRemaining);
                return (
                  <AlertRow
                    key={alert.key}
                    title={alert.productName}
                    subtitle={`${alert.presentationLabel} · Lote ${alert.batchNumber} · ${alert.stock} u.`}
                    badge={describeExpiry(alert.daysRemaining)}
                    color={color}
                  />
                );
              })}
            </InfoCard>
          ) : null}

          {lowStockAlerts.length > 0 ? (
            <InfoCard title="Stock bajo">
              {lowStockAlerts.map((alert) => (
                <AlertRow
                  key={alert.key}
                  title={alert.productName}
                  subtitle={alert.presentationLabel}
                  badge={`${alert.stock} u.`}
                  color={alert.stock === 0 ? COLORS.error : COLORS.warning}
                />
              ))}
            </InfoCard>
          ) : null}

          {purchases.data.length > 0 ? (
            <InfoCard title="Compras por recibir">
              {purchases.data.map((purchase) => (
                <AlertRow
                  key={purchase.id}
                  title={purchase.invoiceNumber}
                  subtitle={`Entrega esperada: ${formatDate(purchase.expectedDeliveryDate)}`}
                  badge={formatCurrency(purchase.total)}
                  color={COLORS.info}
                />
              ))}
            </InfoCard>
          ) : null}

          {alertCount === 0 && purchases.data.length === 0 ? (
            <View style={styles.allClear} accessible accessibilityLabel="Todo en orden. No hay alertas pendientes.">
              <Ionicons name="checkmark-circle" size={56} color={COLORS.success} />
              <Text style={styles.allClearTitle}>Todo en orden</Text>
              <Text style={styles.allClearText}>No hay alertas pendientes.</Text>
            </View>
          ) : null}
        </ScrollView>
      ) : null}
    </View>
  );
}

function AlertRow({ title, subtitle, badge, color }: { title: string; subtitle: string; badge: string; color: string }) {
  return (
    <View style={styles.row} accessible accessibilityLabel={`${title}. ${subtitle}. ${badge}`}>
      <View style={styles.rowInfo}>
        <Text style={styles.rowTitle} numberOfLines={1}>
          {title}
        </Text>
        <Text style={styles.rowSubtitle}>{subtitle}</Text>
      </View>
      <StatusBadge label={badge} color={color} size="sm" />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.background },
  content: { paddingBottom: LIST_BOTTOM_PADDING },
  summary: { flexDirection: 'row', flexWrap: 'wrap', gap: SPACING.sm, padding: SPACING.md },
  reminder: { paddingHorizontal: SPACING.md, gap: SPACING.sm },
  reminderText: { fontSize: FONT_SIZE.sm, color: COLORS.textSecondary },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    padding: SPACING.md,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  rowInfo: { flex: 1 },
  rowTitle: { fontSize: FONT_SIZE.md, fontWeight: FONT_WEIGHT.semibold, color: COLORS.textPrimary },
  rowSubtitle: { fontSize: FONT_SIZE.xs + 1, color: COLORS.textMuted, marginTop: 2 },
  allClear: { alignItems: 'center', gap: SPACING.sm, padding: SPACING.xxl },
  allClearTitle: { fontSize: FONT_SIZE.xl, fontWeight: FONT_WEIGHT.bold, color: COLORS.textPrimary },
  allClearText: { fontSize: FONT_SIZE.md, color: COLORS.textMuted },
});
