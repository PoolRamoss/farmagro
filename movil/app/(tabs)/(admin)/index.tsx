import React from 'react';
import { RefreshControl, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router, type Href } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { ErrorState, InlineAlert, LoadingState, StatusBadge, SummaryCard } from '@/components/common';
import { COLORS, DELIVERY_STATUS_COLORS, TRANSACTION_STATUS_COLORS, withAlpha } from '@/constants/colors';
import { DELIVERY_STATUS_LABELS, PAYMENT_METHOD_LABELS, TRANSACTION_STATUS_LABELS } from '@/constants/labels';
import { FONT_SIZE, FONT_WEIGHT, LIST_BOTTOM_PADDING, RADIUS, SHADOW, SPACING } from '@/constants/theme';
import { useAdminDashboard } from '@/features/dashboard/hooks/use-admin-dashboard';
import { useAuthStore } from '@/store/auth.store';
import { formatCurrency, formatLongDate, getFirstWord } from '@/utils/format';

interface QuickLink {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  color: string;
  href: Href;
}

const QUICK_LINKS: QuickLink[] = [
  { icon: 'people', label: 'Personas', color: COLORS.admin, href: '/(admin)/persons' },
  { icon: 'leaf', label: 'Productos', color: COLORS.success, href: '/(admin)/products' },
  { icon: 'business', label: 'Proveedores', color: COLORS.info, href: '/(admin)/suppliers' },
  { icon: 'receipt', label: 'Ventas', color: COLORS.warehouse, href: '/(admin)/more' },
];

export default function AdminDashboardScreen() {
  const insets = useSafeAreaInsets();
  const fullName = useAuthStore((state) => state.fullName);
  const { data: dashboard, loading, error, refreshing, refetch, refresh } = useAdminDashboard();
  const partialError =
    dashboard.failedSections.length > 0 ? `No se pudo cargar: ${dashboard.failedSections.join(', ')}.` : null;

  return (
    <ScrollView
      style={styles.root}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} colors={[COLORS.primary]} />}
    >
      <View style={[styles.hero, { paddingTop: insets.top + SPACING.lg }]}>
        <View style={styles.heroText}>
          <Text style={styles.heroLabel}>Panel de control</Text>
          <Text style={styles.heroName} accessibilityRole="header">
            {getFirstWord(fullName)}
          </Text>
          <Text style={styles.heroDate}>{formatLongDate(new Date())}</Text>
        </View>
        <View style={styles.heroBadge}>
          <Ionicons name="shield-checkmark" size={28} color={COLORS.white} />
        </View>
      </View>

      {loading ? <LoadingState message="Cargando panel..." /> : null}
      {!loading && error ? <ErrorState message={error} onRetry={refetch} /> : null}
      {!loading && !error ? (
        <>
          <InlineAlert message={partialError} />
          <View style={styles.metrics}>
            <SummaryCard icon="receipt" color={COLORS.primary} label="Ventas hoy" value={String(dashboard.todaySales.length)} />
            <SummaryCard icon="cash-outline" color={COLORS.info} label="Cobrado hoy" value={formatCurrency(dashboard.todayRevenue)} />
            <SummaryCard icon="time-outline" color={COLORS.warning} label="Pendientes" value={String(dashboard.pendingSales)} />
            <SummaryCard icon="globe-outline" color={COLORS.info} label="Pedidos web por atender" value={String(dashboard.pendingWebOrders)} />
            <SummaryCard icon="bicycle-outline" color={COLORS.courier} label="Entregas activas" value={String(dashboard.activeDeliveries.length)} />
            <SummaryCard icon="people-outline" color={COLORS.warehouse} label="Personas" value={String(dashboard.personCount)} />
            <SummaryCard icon="leaf-outline" color={COLORS.success} label="Productos activos" value={String(dashboard.activeProductCount)} />
          </View>

          <Section title="Ventas de hoy">
            {dashboard.todaySales.length === 0 ? (
              <EmptyRow icon="receipt-outline" text="Sin ventas hoy" />
            ) : (
              dashboard.todaySales.map((sale) => (
                <View key={sale.id} style={styles.row}>
                  <View style={styles.rowInfo}>
                    <Text style={styles.rowTitle}>{sale.invoiceNumber}</Text>
                    <Text style={styles.rowSubtitle}>{sale.paymentMethod ? PAYMENT_METHOD_LABELS[sale.paymentMethod] : '—'}</Text>
                  </View>
                  <View style={styles.rowRight}>
                    <Text style={styles.rowAmount}>{formatCurrency(sale.total)}</Text>
                    <StatusBadge label={TRANSACTION_STATUS_LABELS[sale.status]} color={TRANSACTION_STATUS_COLORS[sale.status]} size="sm" />
                  </View>
                </View>
              ))
            )}
          </Section>

          <Section title="Entregas activas">
            {dashboard.activeDeliveries.length === 0 ? (
              <EmptyRow icon="bicycle-outline" text="Sin entregas en curso" />
            ) : (
              dashboard.activeDeliveries.map((delivery) => (
                <View key={delivery.id} style={styles.row}>
                  <View style={styles.rowInfo}>
                    <Text style={styles.rowTitle}>Entrega #{delivery.id}</Text>
                    <Text style={styles.rowSubtitle} numberOfLines={1}>
                      {delivery.deliveryAddress ?? 'Sin dirección'}
                    </Text>
                  </View>
                  <StatusBadge label={DELIVERY_STATUS_LABELS[delivery.status]} color={DELIVERY_STATUS_COLORS[delivery.status]} size="sm" />
                </View>
              ))
            )}
          </Section>

          <Section title="Gestión">
            <View style={styles.quickGrid}>
              {QUICK_LINKS.map((link) => (
                <TouchableOpacity
                  key={link.label}
                  style={[styles.quickButton, { borderColor: withAlpha(link.color, '30') }]}
                  onPress={() => router.push(link.href)}
                  accessibilityRole="button"
                  accessibilityLabel={`Ir a ${link.label}`}
                >
                  <View style={[styles.quickIcon, { backgroundColor: withAlpha(link.color, '15') }]}>
                    <Ionicons name={link.icon} size={22} color={link.color} />
                  </View>
                  <Text style={styles.quickLabel}>{link.label}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </Section>
        </>
      ) : null}
    </ScrollView>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle} accessibilityRole="header">
        {title}
      </Text>
      <View style={styles.sectionCard}>{children}</View>
    </View>
  );
}

function EmptyRow({ icon, text }: { icon: keyof typeof Ionicons.glyphMap; text: string }) {
  return (
    <View style={styles.emptyRow}>
      <Ionicons name={icon} size={20} color={COLORS.textMuted} />
      <Text style={styles.emptyText}>{text}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.background },
  content: { paddingBottom: LIST_BOTTOM_PADDING },
  hero: {
    backgroundColor: COLORS.primaryDark,
    paddingBottom: SPACING.xl,
    paddingHorizontal: SPACING.md,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  heroText: { flex: 1 },
  heroLabel: { color: COLORS.accent, fontSize: FONT_SIZE.sm, fontWeight: FONT_WEIGHT.semibold },
  heroName: { color: COLORS.white, fontSize: FONT_SIZE.xxl, fontWeight: FONT_WEIGHT.extrabold, marginTop: 2 },
  heroDate: { color: COLORS.accent, fontSize: FONT_SIZE.sm, marginTop: SPACING.xs },
  heroBadge: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: COLORS.admin,
    justifyContent: 'center',
    alignItems: 'center',
  },
  metrics: { flexDirection: 'row', flexWrap: 'wrap', gap: SPACING.sm, padding: SPACING.md },
  section: { paddingHorizontal: SPACING.md, paddingTop: SPACING.md },
  sectionTitle: { fontSize: FONT_SIZE.md, fontWeight: FONT_WEIGHT.bold, color: COLORS.textPrimary, marginBottom: SPACING.sm },
  sectionCard: {
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    overflow: 'hidden',
    ...SHADOW.sm,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    padding: SPACING.md,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  rowInfo: { flex: 1 },
  rowTitle: { fontSize: FONT_SIZE.sm, fontWeight: FONT_WEIGHT.bold, color: COLORS.textPrimary },
  rowSubtitle: { fontSize: FONT_SIZE.xs, color: COLORS.textMuted, marginTop: 1 },
  rowRight: { alignItems: 'flex-end', gap: 3 },
  rowAmount: { fontSize: FONT_SIZE.sm, fontWeight: FONT_WEIGHT.extrabold, color: COLORS.primary },
  emptyRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: SPACING.sm, padding: SPACING.lg },
  emptyText: { color: COLORS.textMuted, fontSize: FONT_SIZE.sm },
  quickGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: SPACING.sm, padding: SPACING.sm },
  quickButton: {
    flexGrow: 1,
    flexBasis: 130,
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.lg,
    padding: SPACING.md,
    alignItems: 'center',
    gap: SPACING.sm,
    borderWidth: 1.5,
  },
  quickIcon: { width: 44, height: 44, borderRadius: RADIUS.md, justifyContent: 'center', alignItems: 'center' },
  quickLabel: { fontSize: FONT_SIZE.xs, fontWeight: FONT_WEIGHT.bold, color: COLORS.textPrimary },
});
