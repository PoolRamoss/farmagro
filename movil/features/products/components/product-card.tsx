import React from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { IconButton } from '@/components/common/icon-button';
import { StatusBadge } from '@/components/common/status-badge';
import { COLORS, TOXICITY_COLORS, withAlpha } from '@/constants/colors';
import { ACTIVE_STATUS_LABELS, getCategoryLabel } from '@/constants/labels';
import { FONT_SIZE, FONT_WEIGHT, RADIUS, SHADOW, SPACING } from '@/constants/theme';
import { getProductPrice } from '@/services/mappers/product.mapper';
import type { Product } from '@/types/product.types';
import { formatCurrency } from '@/utils/format';

const VISIBLE_CATEGORIES = 2;

interface ProductCardProps {
  product: Product;
  onPress: (product: Product) => void;
  onEdit?: (product: Product) => void;
  onToggleStatus?: (product: Product) => void;
}

export function ProductCard({ product, onPress, onEdit, onToggleStatus }: ProductCardProps) {
  const price = getProductPrice(product);
  const toxicityColor = product.toxicityLevel ? TOXICITY_COLORS[product.toxicityLevel] : COLORS.textMuted;
  const hiddenCategories = product.categories.length - VISIBLE_CATEGORIES;

  return (
    <View style={[styles.card, !product.active && styles.cardInactive]}>
      <Pressable
        style={styles.cardContent}
        onPress={() => onPress(product)}
        accessibilityRole="button"
        accessibilityLabel={`${product.name}${price !== undefined ? `, ${formatCurrency(price)}` : ''}`}
        accessibilityHint="Abre el detalle del producto"
      >
        <View style={styles.imageWrap}>
          {product.imageUrl ? (
            <Image source={{ uri: product.imageUrl }} style={styles.image} resizeMode="cover" accessibilityIgnoresInvertColors />
          ) : (
            <Ionicons name="leaf-outline" size={24} color={COLORS.primary} />
          )}
        </View>
        <View style={styles.info}>
          <Text style={styles.name} numberOfLines={1}>
            {product.name}
          </Text>
          {product.brand ? <Text style={styles.detail}>{product.brand}</Text> : null}
          <View style={styles.row}>
            {product.toxicityLevel ? (
              <StatusBadge label={`Clase ${product.toxicityLevel}`} color={toxicityColor} size="sm" />
            ) : null}
            {product.requiresLicense ? <StatusBadge label="Requiere licencia" color={COLORS.warning} size="sm" /> : null}
            {!product.active ? <StatusBadge label={ACTIVE_STATUS_LABELS.inactive} color={COLORS.inactive} size="sm" /> : null}
          </View>
          {product.categories.length > 0 ? (
            <Text style={styles.categories} numberOfLines={1}>
              {product.categories.slice(0, VISIBLE_CATEGORIES).map(getCategoryLabel).join(' · ')}
              {hiddenCategories > 0 ? ` +${hiddenCategories}` : ''}
            </Text>
          ) : null}
          {price !== undefined ? <Text style={styles.price}>{formatCurrency(price)}</Text> : null}
        </View>
        {!onEdit && !onToggleStatus ? <Ionicons name="chevron-forward" size={16} color={COLORS.textMuted} /> : null}
      </Pressable>
      {onEdit || onToggleStatus ? (
        <View style={styles.actions}>
          {onEdit ? (
            <IconButton
              icon="create-outline"
              accessibilityLabel={`Editar ${product.name}`}
              onPress={() => onEdit(product)}
              color={COLORS.primary}
              size={18}
              style={styles.actionButton}
            />
          ) : null}
          {onToggleStatus ? (
            <IconButton
              icon={product.active ? 'ban-outline' : 'refresh-outline'}
              accessibilityLabel={product.active ? `Desactivar ${product.name}` : `Restaurar ${product.name}`}
              onPress={() => onToggleStatus(product)}
              color={product.active ? COLORS.error : COLORS.success}
              size={18}
              style={[styles.actionButton, { backgroundColor: product.active ? COLORS.errorSoft : COLORS.successSoft }]}
            />
          ) : null}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm + SPACING.xs,
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    padding: SPACING.sm + SPACING.xs,
    borderWidth: 1,
    borderColor: COLORS.border,
    ...SHADOW.sm,
  },
  cardContent: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: SPACING.sm + SPACING.xs },
  cardInactive: { opacity: 0.6, backgroundColor: COLORS.surfaceMuted },
  imageWrap: {
    width: 60,
    height: 60,
    borderRadius: RADIUS.sm,
    backgroundColor: COLORS.primarySoft,
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden',
  },
  image: { width: 60, height: 60 },
  info: { flex: 1, gap: 3 },
  name: { fontSize: FONT_SIZE.md, fontWeight: FONT_WEIGHT.bold, color: COLORS.textPrimary },
  detail: { fontSize: FONT_SIZE.xs + 1, color: COLORS.textMuted },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: SPACING.xs },
  categories: { fontSize: FONT_SIZE.xs, color: COLORS.primaryDark, backgroundColor: withAlpha(COLORS.accent, '33'), alignSelf: 'flex-start', paddingHorizontal: SPACING.xs + 2, borderRadius: RADIUS.sm },
  price: { fontSize: FONT_SIZE.md, fontWeight: FONT_WEIGHT.extrabold, color: COLORS.primary },
  actions: { gap: SPACING.xs },
  actionButton: { backgroundColor: COLORS.primarySoft, borderRadius: RADIUS.sm, minWidth: 36, minHeight: 36 },
});
