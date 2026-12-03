import React, { useCallback, useMemo, useState } from 'react';
import { FlatList, RefreshControl, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import {
  AppHeader,
  AppButton,
  ChipGroup,
  EmptyState,
  ErrorState,
  InlineAlert,
  LoadingState,
  SearchBar,
  type ChipOption,
} from '@/components/common';
import { COLORS } from '@/constants/colors';
import { supplierDetailRoute } from '@/constants/routes';
import { LIST_BOTTOM_PADDING, SPACING } from '@/constants/theme';
import { SupplierCard } from '@/features/suppliers/components/supplier-card';
import { SupplierForm } from '@/features/suppliers/components/supplier-form';
import { useSuppliers } from '@/features/suppliers/hooks/use-suppliers';
import { useSupplierMutations } from '@/features/suppliers/hooks/use-supplier-mutations';
import { MasterReportActions } from '@/features/reports/components/master-report-actions';
import type { StatusFilter } from '@/types/person.types';
import type { Supplier, SupplierRequest } from '@/types/supplier.types';
import { matchesQuery, pluralize } from '@/utils/search';

const STATUS_OPTIONS: ChipOption<StatusFilter>[] = [
  { value: 'active', label: 'Activos' },
  { value: 'inactive', label: 'Inactivos' },
  { value: 'all', label: 'Todos' },
];

type FormTarget = Supplier | null | undefined;

export default function AdminSuppliersScreen() {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('active');
  const [formTarget, setFormTarget] = useState<FormTarget>(undefined);

  const { data: suppliers, loading, error, refreshing, refetch, refresh } = useSuppliers(statusFilter);
  const { save, statusToggle } = useSupplierMutations(refetch);

  const visibleSuppliers = useMemo(
    () =>
      suppliers.filter((supplier) =>
        matchesQuery(search, [supplier.businessName, supplier.documentNumber, supplier.contactName, supplier.email]),
      ),
    [suppliers, search],
  );

  const handleSubmit = useCallback((payload: SupplierRequest) => save(payload, formTarget?.id), [formTarget, save]);

  const openDetail = useCallback((supplier: Supplier) => router.push(supplierDetailRoute(supplier.id)), []);

  return (
    <View style={styles.root}>
      <AppHeader
        title="Proveedores"
        subtitle={pluralize(visibleSuppliers.length, 'proveedor', 'proveedores')}
      />
      <AppButton
        label="Agregar proveedor"
        icon="add-circle-outline"
        onPress={() => setFormTarget(null)}
        style={styles.addButton}
      />
      <SearchBar value={search} onChangeText={setSearch} placeholder="Buscar por razón social, RUC o contacto" />
      <View style={styles.filters}>
        <ChipGroup label="Filtrar por estado" options={STATUS_OPTIONS} value={statusFilter} onChange={setStatusFilter} />
      </View>
      <MasterReportActions resource="suppliers" status={statusFilter} />
      <InlineAlert message={statusToggle.error} onDismiss={statusToggle.clearError} />

      {loading ? <LoadingState message="Cargando proveedores..." /> : null}
      {!loading && error ? <ErrorState message={error} onRetry={refetch} /> : null}
      {!loading && !error ? (
        <FlatList
          data={visibleSuppliers}
          keyExtractor={(supplier) => supplier.id}
          renderItem={({ item }) => (
            <SupplierCard
              supplier={item}
              onPress={openDetail}
              onEdit={setFormTarget}
              onToggleStatus={statusToggle.pending ? undefined : statusToggle.requestToggle}
            />
          )}
          contentContainerStyle={styles.list}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} colors={[COLORS.primary]} />}
          showsVerticalScrollIndicator={false}
          ListEmptyComponent={
            <EmptyState icon="business-outline" title="Sin proveedores" subtitle="No hay proveedores para los filtros aplicados." />
          }
        />
      ) : null}

      {formTarget !== undefined ? (
        <SupplierForm
          key={formTarget?.id ?? 'new'}
          visible
          supplier={formTarget}
          onClose={() => setFormTarget(undefined)}
          onSubmit={handleSubmit}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.background },
  addButton: { marginHorizontal: SPACING.md, marginTop: SPACING.sm },
  filters: { paddingHorizontal: SPACING.md },
  list: { padding: SPACING.md, gap: SPACING.sm, paddingBottom: LIST_BOTTOM_PADDING },
});
