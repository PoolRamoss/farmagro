import React, { useMemo, useState } from 'react';
import { FlatList, Modal, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { AppButton, ErrorState, IconButton, LoadingState, SearchBar } from '@/components/common';
import { COLORS } from '@/constants/colors';
import { SEARCH_DEBOUNCE_MS, SEARCH_MIN_LENGTH } from '@/constants/config';
import { FONT_SIZE, FONT_WEIGHT, RADIUS, SPACING } from '@/constants/theme';
import { useProducts } from '@/features/products/hooks/use-products';
import { useDebouncedValue } from '@/hooks/use-debounced-value';
import type { Presentation, Product } from '@/types/product.types';
import { formatCurrency } from '@/utils/format';
import { matchesQuery } from '@/utils/search';
import { isSellable } from '../utils/sale-draft';

const MAX_RESULTS = 8;

interface ProductPickerProps {
  accentColor: string;
  onPick: (product: Product, presentation: Presentation) => void;
}

/** Searches the active catalog locally and asks for the presentation before adding it to the cart. */
export function ProductPicker({ accentColor, onPick }: ProductPickerProps) {
  const insets = useSafeAreaInsets();
  const [query, setQuery] = useState('');
  const debouncedQuery = useDebouncedValue(query, SEARCH_DEBOUNCE_MS);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const { data: products, loading, error, refetch } = useProducts('active');

  const results = useMemo(
    () =>
      debouncedQuery.trim().length < SEARCH_MIN_LENGTH
        ? []
        : products.filter((product) => matchesQuery(debouncedQuery, [product.name, product.brand])).slice(0, MAX_RESULTS),
    [products, debouncedQuery],
  );

  const pickPresentation = (presentation: Presentation) => {
    if (!selectedProduct) return;
    onPick(selectedProduct, presentation);
    setSelectedProduct(null);
    setQuery('');
  };

  if (loading) return <LoadingState message="Cargando catálogo..." color={accentColor} />;
  if (error) return <ErrorState message={error} onRetry={refetch} />;

  return (
    <View>
      <SearchBar value={query} onChangeText={setQuery} placeholder="Buscar producto por nombre o marca" />
      {debouncedQuery.trim().length > 0 && debouncedQuery.trim().length < SEARCH_MIN_LENGTH ? (
        <Text style={styles.hint}>Escribe al menos {SEARCH_MIN_LENGTH} caracteres.</Text>
      ) : null}
      {debouncedQuery.trim().length >= SEARCH_MIN_LENGTH && results.length === 0 ? (
        <Text style={styles.hint}>No hay productos que coincidan.</Text>
      ) : null}
      {results.map((product) => (
        <TouchableOpacity
          key={product.id}
          style={styles.resultRow}
          onPress={() => setSelectedProduct(product)}
          accessibilityRole="button"
          accessibilityLabel={`Elegir ${product.name}`}
        >
          <Ionicons name="leaf-outline" size={16} color={accentColor} />
          <View style={styles.resultInfo}>
            <Text style={styles.resultName}>{product.name}</Text>
            <Text style={styles.resultSubtitle}>{product.brand ?? '—'}</Text>
          </View>
          <Ionicons name="add-circle-outline" size={20} color={accentColor} />
        </TouchableOpacity>
      ))}

      <Modal visible={selectedProduct !== null} animationType="slide" onRequestClose={() => setSelectedProduct(null)}>
        <View style={[styles.modal, { paddingTop: insets.top, paddingBottom: insets.bottom }]} accessibilityViewIsModal>
          <View style={styles.modalHeader}>
            <IconButton icon="close" accessibilityLabel="Cerrar selección de presentación" onPress={() => setSelectedProduct(null)} />
            <Text style={styles.modalTitle} accessibilityRole="header">
              Elige la presentación
            </Text>
            <View style={styles.modalSpacer} />
          </View>
          <Text style={styles.modalProduct}>{selectedProduct?.name}</Text>
          <FlatList
            data={selectedProduct?.presentations ?? []}
            keyExtractor={(presentation) => presentation.id}
            contentContainerStyle={styles.presentationList}
            renderItem={({ item }) => {
              const sellable = isSellable(item);
              return (
                <TouchableOpacity
                  style={[styles.presentationRow, !sellable && styles.disabled]}
                  onPress={() => pickPresentation(item)}
                  disabled={!sellable}
                  accessibilityRole="button"
                  accessibilityLabel={`${item.label}, ${formatCurrency(item.salePrice)}${sellable ? '' : ', sin stock disponible'}`}
                  accessibilityState={{ disabled: !sellable }}
                >
                  <View style={styles.resultInfo}>
                    <Text style={styles.resultName}>{item.label}</Text>
                    <Text style={styles.resultSubtitle}>
                      {sellable ? `Stock: ${item.currentStock}` : 'Sin lote o stock disponible'}
                    </Text>
                  </View>
                  <Text style={[styles.price, { color: accentColor }]}>{formatCurrency(item.salePrice)}</Text>
                </TouchableOpacity>
              );
            }}
            ListEmptyComponent={<Text style={styles.hint}>Este producto no tiene presentaciones registradas.</Text>}
          />
          <AppButton label="Cancelar" variant="outline" onPress={() => setSelectedProduct(null)} style={styles.cancel} />
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  hint: { fontSize: FONT_SIZE.sm, color: COLORS.textMuted, paddingHorizontal: SPACING.md, paddingVertical: SPACING.xs },
  resultRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    minHeight: 48,
    paddingHorizontal: SPACING.md,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  resultInfo: { flex: 1 },
  resultName: { fontSize: FONT_SIZE.md, fontWeight: FONT_WEIGHT.semibold, color: COLORS.textPrimary },
  resultSubtitle: { fontSize: FONT_SIZE.xs + 1, color: COLORS.textMuted },
  modal: { flex: 1, backgroundColor: COLORS.background },
  modalHeader: { flexDirection: 'row', alignItems: 'center', padding: SPACING.sm, borderBottomWidth: 1, borderBottomColor: COLORS.border },
  modalTitle: { flex: 1, textAlign: 'center', fontSize: FONT_SIZE.lg, fontWeight: FONT_WEIGHT.bold, color: COLORS.textPrimary },
  modalSpacer: { width: 40 },
  modalProduct: { fontSize: FONT_SIZE.md, color: COLORS.textSecondary, padding: SPACING.md },
  presentationList: { padding: SPACING.md, gap: SPACING.sm },
  presentationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    padding: SPACING.md,
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  price: { fontSize: FONT_SIZE.md, fontWeight: FONT_WEIGHT.extrabold },
  disabled: { opacity: 0.5 },
  cancel: { margin: SPACING.md },
});
