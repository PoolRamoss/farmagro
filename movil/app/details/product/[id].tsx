import React, { useCallback, useState } from 'react';
import { Image, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Redirect, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import {
  AppButton,
  AppHeader,
  ErrorState,
  InfoCard,
  InfoRow,
  InlineAlert,
  LoadingState,
  StatusBadge,
} from '@/components/common';
import { COLORS, TOXICITY_COLORS } from '@/constants/colors';
import { DETAIL_EDIT_ROLES, DETAIL_ID_PATTERNS, DETAIL_ROUTE_ROLES, ROLE_HOME_ROUTES } from '@/constants/routes';
import { ACTIVE_STATUS_LABELS, TOXICITY_LABELS, getCategoryLabel } from '@/constants/labels';
import { FONT_SIZE, FONT_WEIGHT, RADIUS, SPACING } from '@/constants/theme';
import { ProductForm } from '@/features/products/components/product-form';
import { useProduct } from '@/features/products/hooks/use-product';
import { useProductMutations } from '@/features/products/hooks/use-product-mutations';
import { useBackNavigation } from '@/hooks/use-back-navigation';
import { useAuthStore } from '@/store/auth.store';
import type { ProductRequest } from '@/types/product.types';
import { formatCurrency } from '@/utils/format';
import { canAccess } from '@/utils/route-access';
import { readIdParam } from '@/utils/route-params';
import { pluralize } from '@/utils/search';

export default function ProductDetailScreen() {
  const params = useLocalSearchParams<{ id?: string }>();
  const productId = readIdParam(params.id, DETAIL_ID_PATTERNS.product);
  const role = useAuthStore((state) => state.role);
  const goBack = useBackNavigation();
  const [editing, setEditing] = useState(false);
  const { data: product, loading, error, refetch } = useProduct(productId ?? '');
  const { save, statusToggle } = useProductMutations(refetch);

  const handleUpdate = useCallback(
    async (payload: ProductRequest) => {
      if (productId) await save(payload, productId);
    },
    [productId, save],
  );

  if (role && !canAccess(role, DETAIL_ROUTE_ROLES.product)) return <Redirect href={ROLE_HOME_ROUTES[role]} />;
  const canEdit = canAccess(role, DETAIL_EDIT_ROLES.product);

  return (
    <View style={styles.root}>
      <AppHeader
        title="Producto"
        onBackPress={goBack}
        actions={canEdit && product ? [{ icon: 'create-outline', accessibilityLabel: 'Editar producto', onPress: () => setEditing(true) }] : []}
      />
      {!productId ? <ErrorState message="El enlace del producto no es válido." onRetry={goBack} retryLabel="Volver" /> : null}
      {productId && loading ? <LoadingState message="Cargando producto..." /> : null}
      {productId && !loading && error ? <ErrorState message={error} onRetry={refetch} /> : null}
      {productId && !loading && !error && product ? (
        <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
          <View style={styles.hero}>
            {product.imageUrl ? (
              <Image
                source={{ uri: product.imageUrl }}
                style={styles.heroImage}
                resizeMode="cover"
                accessibilityLabel={`Imagen de ${product.name}`}
              />
            ) : (
              <View style={styles.heroFallback}>
                <Ionicons name="leaf-outline" size={44} color={COLORS.primary} />
              </View>
            )}
            <Text style={styles.name} accessibilityRole="header">
              {product.name}
            </Text>
            {product.brand ? <Text style={styles.brand}>{product.brand}</Text> : null}
            <View style={styles.badges}>
              <StatusBadge
                label={product.active ? ACTIVE_STATUS_LABELS.active : ACTIVE_STATUS_LABELS.inactive}
                color={product.active ? COLORS.success : COLORS.inactive}
                size="sm"
              />
              {product.toxicityLevel ? (
                <StatusBadge label={`Clase ${product.toxicityLevel}`} color={TOXICITY_COLORS[product.toxicityLevel]} size="sm" />
              ) : null}
              {product.requiresLicense ? <StatusBadge label="Requiere licencia" color={COLORS.warning} size="sm" /> : null}
            </View>
          </View>

          <InfoCard title="Información general">
            <InfoRow icon="information-circle-outline" label="Descripción" value={product.description} />
            <InfoRow icon="flask-outline" label="Principio activo" value={product.activeIngredient} />
            <InfoRow icon="document-text-outline" label="Registro sanitario" value={product.sanitaryRegistration} />
            <InfoRow icon="pricetags-outline" label="Categorías" value={product.categories.map(getCategoryLabel).join(', ')} />
            {product.toxicityLevel ? (
              <InfoRow icon="warning-outline" label="Toxicidad" value={TOXICITY_LABELS[product.toxicityLevel]} iconColor={TOXICITY_COLORS[product.toxicityLevel]} />
            ) : null}
          </InfoCard>

          {product.presentations.length > 0 ? (
            <InfoCard title={`Presentaciones (${product.presentations.length})`}>
              {product.presentations.map((presentation) => (
                <View key={presentation.id} style={styles.presentationRow}>
                  <View style={styles.presentationInfo}>
                    <Text style={styles.presentationName}>{presentation.label}</Text>
                    <Text style={styles.presentationSubtitle}>
                      Stock: {presentation.currentStock} · {pluralize(presentation.batches.length, 'lote', 'lotes')}
                    </Text>
                  </View>
                  <Text style={styles.presentationPrice}>{formatCurrency(presentation.salePrice)}</Text>
                </View>
              ))}
            </InfoCard>
          ) : null}

          {canEdit ? (
            <View style={styles.actions}>
              <InlineAlert message={statusToggle.error} onDismiss={statusToggle.clearError} />
              <AppButton label="Editar producto" icon="create-outline" onPress={() => setEditing(true)} />
              <AppButton
                label={product.active ? 'Desactivar' : 'Restaurar'}
                icon={product.active ? 'ban-outline' : 'refresh-outline'}
                variant={product.active ? 'danger' : 'outline'}
                onPress={() => statusToggle.requestToggle(product)}
                loading={statusToggle.pending}
              />
            </View>
          ) : null}
        </ScrollView>
      ) : null}

      {editing && product ? (
        <ProductForm key={product.id} visible product={product} onClose={() => setEditing(false)} onSubmit={handleUpdate} />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.background },
  content: { paddingBottom: SPACING.xxl },
  hero: { alignItems: 'center', gap: SPACING.sm, paddingVertical: SPACING.lg, paddingHorizontal: SPACING.md },
  heroImage: { width: 120, height: 120, borderRadius: RADIUS.lg },
  heroFallback: {
    width: 120,
    height: 120,
    borderRadius: RADIUS.lg,
    backgroundColor: COLORS.primarySoft,
    justifyContent: 'center',
    alignItems: 'center',
  },
  name: { fontSize: FONT_SIZE.xl, fontWeight: FONT_WEIGHT.extrabold, color: COLORS.textPrimary, textAlign: 'center' },
  brand: { fontSize: FONT_SIZE.md, color: COLORS.textSecondary },
  badges: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: SPACING.xs },
  presentationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    padding: SPACING.md,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  presentationInfo: { flex: 1 },
  presentationName: { fontSize: FONT_SIZE.md, fontWeight: FONT_WEIGHT.semibold, color: COLORS.textPrimary },
  presentationSubtitle: { fontSize: FONT_SIZE.xs + 1, color: COLORS.textMuted },
  presentationPrice: { fontSize: FONT_SIZE.md, fontWeight: FONT_WEIGHT.extrabold, color: COLORS.primary },
  actions: { padding: SPACING.md, gap: SPACING.sm },
});
