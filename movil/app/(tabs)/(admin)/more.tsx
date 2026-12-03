import React, { useState } from 'react';
import { FlatList, RefreshControl, StyleSheet, Text, View } from 'react-native';
import {
  AppButton,
  AppHeader,
  ChipGroup,
  EmptyState,
  ErrorState,
  InlineAlert,
  LoadingState,
  type ChipOption,
} from '@/components/common';
import { COLORS, TRANSACTION_STATUS_COLORS } from '@/constants/colors';
import { TRANSACTION_STATUS_LABELS } from '@/constants/labels';
import { FONT_SIZE, FONT_WEIGHT, LIST_BOTTOM_PADDING, SPACING } from '@/constants/theme';
import { useSignOut } from '@/features/auth/hooks/use-sign-out';
import { SaleCard } from '@/features/sales/components/sale-card';
import { useSaleActions } from '@/features/sales/hooks/use-sale-actions';
import { useSales, type SaleFilter } from '@/features/sales/hooks/use-sales';
import { useAuthStore } from '@/store/auth.store';
import { TRANSACTION_STATUSES } from '@/types/sale.types';

const STATUS_OPTIONS: ChipOption<SaleFilter>[] = [
  { value: 'all', label: 'Todas' },
  ...TRANSACTION_STATUSES.map((status) => ({
    value: status,
    label: TRANSACTION_STATUS_LABELS[status],
    color: TRANSACTION_STATUS_COLORS[status],
  })),
];

/** Admin operations: every sale with pay/cancel actions, plus sign-out. */
export default function AdminMoreScreen() {
  const fullName = useAuthStore((state) => state.fullName);
  const requestSignOut = useSignOut();
  const [statusFilter, setStatusFilter] = useState<SaleFilter>('all');
  const { data: sales, loading, error, refreshing, refetch, refresh } = useSales(statusFilter);
  const saleActions = useSaleActions(refetch);

  return (
    <View style={styles.root}>
      <AppHeader title="Operaciones" subtitle={fullName} />
      <FlatList
        data={loading || error ? [] : sales}
        keyExtractor={(sale) => String(sale.id)}
        renderItem={({ item }) => (
          <SaleCard sale={item} onAction={saleActions.requestAction} actionsDisabled={saleActions.pending} />
        )}
        contentContainerStyle={styles.list}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} colors={[COLORS.primary]} />}
        showsVerticalScrollIndicator={false}
        ListHeaderComponent={
          <View style={styles.header}>
            <Text style={styles.sectionTitle} accessibilityRole="header">
              Ventas
            </Text>
            <ChipGroup label="Filtrar ventas por estado" options={STATUS_OPTIONS} value={statusFilter} onChange={setStatusFilter} scrollable />
            <InlineAlert message={saleActions.error} onDismiss={saleActions.clearError} />
            {loading ? <LoadingState message="Cargando ventas..." /> : null}
            {!loading && error ? <ErrorState message={error} onRetry={refetch} /> : null}
          </View>
        }
        ListEmptyComponent={
          loading || error ? null : <EmptyState icon="receipt-outline" title="Sin ventas" subtitle="No hay ventas con ese estado." />
        }
        ListFooterComponent={
          <AppButton label="Cerrar sesión" icon="log-out-outline" variant="danger" onPress={requestSignOut} style={styles.signOut} />
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.background },
  list: { padding: SPACING.md, gap: SPACING.sm, paddingBottom: LIST_BOTTOM_PADDING },
  header: { gap: SPACING.xs },
  sectionTitle: { fontSize: FONT_SIZE.lg, fontWeight: FONT_WEIGHT.bold, color: COLORS.textPrimary },
  signOut: { marginTop: SPACING.lg },
});
