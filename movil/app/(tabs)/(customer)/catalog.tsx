import { getCategoryLabel } from '@/constants/labels';
import React, { useCallback, useMemo, useState } from 'react';
import { FlatList, RefreshControl, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import {
  AppHeader,
  ChipGroup,
  EmptyState,
  ErrorState,
  LoadingState,
  SearchBar,
  type ChipOption,
} from '@/components/common';
import { COLORS } from '@/constants/colors';
import { productDetailRoute } from '@/constants/routes';
import { LIST_BOTTOM_PADDING, SPACING } from '@/constants/theme';
import { ProductCard } from '@/features/products/components/product-card';
import { useProducts } from '@/features/products/hooks/use-products';
import type { Product } from '@/types/product.types';
import { matchesQuery, pluralize } from '@/utils/search';

const ALL_CATEGORIES = 'all';

export default function CustomerCatalogScreen() {
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<string>(ALL_CATEGORIES);
  const { data: products, loading, error, refreshing, refetch, refresh } = useProducts('active');

  const categoryOptions = useMemo<ChipOption<string>[]>(
    () => [
      { value: ALL_CATEGORIES, label: 'Todas' },
      ...Array.from(new Set(products.flatMap((product) => product.categories))).map((name) => ({ value: name, label: getCategoryLabel(name) })),
    ],
    [products],
  );

  const visibleProducts = useMemo(
    () =>
      products.filter(
        (product) =>
          (category === ALL_CATEGORIES || product.categories.includes(category)) &&
          matchesQuery(search, [product.name, product.brand, product.activeIngredient]),
      ),
    [products, category, search],
  );

  const openDetail = useCallback((product: Product) => router.push(productDetailRoute(product.id)), []);

  return (
    <View style={styles.root}>
      <AppHeader title="Catálogo" subtitle={pluralize(visibleProducts.length, 'producto', 'productos')} />
      <SearchBar value={search} onChangeText={setSearch} placeholder="Buscar por nombre, marca o ingrediente" />
      <View style={styles.filters}>
        <ChipGroup label="Filtrar por categoría" options={categoryOptions} value={category} onChange={setCategory} scrollable />
      </View>
      {loading ? <LoadingState message="Cargando catálogo..." /> : null}
      {!loading && error ? <ErrorState message={error} onRetry={refetch} /> : null}
      {!loading && !error ? (
        <FlatList
          data={visibleProducts}
          keyExtractor={(product) => product.id}
          renderItem={({ item }) => <ProductCard product={item} onPress={openDetail} />}
          contentContainerStyle={styles.list}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} colors={[COLORS.primary]} />}
          showsVerticalScrollIndicator={false}
          ListEmptyComponent={<EmptyState icon="leaf-outline" title="Sin productos" subtitle="No encontramos productos con esos filtros." />}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.background },
  filters: { paddingHorizontal: SPACING.md },
  list: { padding: SPACING.md, gap: SPACING.sm, paddingBottom: LIST_BOTTOM_PADDING },
});
