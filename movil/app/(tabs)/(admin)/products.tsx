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
import { productDetailRoute } from '@/constants/routes';
import { LIST_BOTTOM_PADDING, SPACING } from '@/constants/theme';
import { ProductCard } from '@/features/products/components/product-card';
import { ProductForm } from '@/features/products/components/product-form';
import { useProducts } from '@/features/products/hooks/use-products';
import { useProductMutations } from '@/features/products/hooks/use-product-mutations';
import { MasterReportActions } from '@/features/reports/components/master-report-actions';
import type { Product, ProductRequest, ProductStatusFilter } from '@/types/product.types';
import { matchesQuery, pluralize } from '@/utils/search';

const STATUS_OPTIONS: ChipOption<ProductStatusFilter>[] = [
  { value: 'active', label: 'Activos' },
  { value: 'inactive', label: 'Inactivos' },
  { value: 'all', label: 'Todos' },
];

type FormTarget = Product | null | undefined;

export default function AdminProductsScreen() {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<ProductStatusFilter>('active');
  const [formTarget, setFormTarget] = useState<FormTarget>(undefined);

  const { data: products, loading, error, refreshing, refetch, refresh } = useProducts(statusFilter);
  const { save, statusToggle } = useProductMutations(refetch);

  const visibleProducts = useMemo(
    () =>
      products.filter((product) =>
        matchesQuery(search, [product.name, product.brand, product.activeIngredient, ...product.categories]),
      ),
    [products, search],
  );

  const handleSubmit = useCallback((payload: ProductRequest) => save(payload, formTarget?.id), [formTarget, save]);

  const openDetail = useCallback((product: Product) => router.push(productDetailRoute(product.id)), []);

  return (
    <View style={styles.root}>
      <AppHeader
        title="Productos"
        subtitle={pluralize(visibleProducts.length, 'producto', 'productos')}
      />
      <AppButton
        label="Agregar producto"
        icon="add-circle-outline"
        onPress={() => setFormTarget(null)}
        style={styles.addButton}
      />
      <SearchBar value={search} onChangeText={setSearch} placeholder="Buscar por nombre, marca o categoría" />
      <View style={styles.filters}>
        <ChipGroup label="Filtrar por estado" options={STATUS_OPTIONS} value={statusFilter} onChange={setStatusFilter} />
      </View>
      <MasterReportActions resource="products" status={statusFilter} />
      <InlineAlert message={statusToggle.error} onDismiss={statusToggle.clearError} />

      {loading ? <LoadingState message="Cargando productos..." /> : null}
      {!loading && error ? <ErrorState message={error} onRetry={refetch} /> : null}
      {!loading && !error ? (
        <FlatList
          data={visibleProducts}
          keyExtractor={(product) => product.id}
          renderItem={({ item }) => (
            <ProductCard
              product={item}
              onPress={openDetail}
              onEdit={setFormTarget}
              onToggleStatus={statusToggle.pending ? undefined : statusToggle.requestToggle}
            />
          )}
          contentContainerStyle={styles.list}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} colors={[COLORS.primary]} />}
          showsVerticalScrollIndicator={false}
          ListEmptyComponent={
            <EmptyState icon="leaf-outline" title="Sin productos" subtitle="No hay productos para los filtros aplicados." />
          }
        />
      ) : null}

      {formTarget !== undefined ? (
        <ProductForm
          key={formTarget?.id ?? 'new'}
          visible
          product={formTarget}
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
