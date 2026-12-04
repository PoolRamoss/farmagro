import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { IconButton } from '@/components/common/icon-button';
import { StatusBadge } from '@/components/common/status-badge';
import { COLORS } from '@/constants/colors';
import { ACTIVE_STATUS_LABELS, getCategoryLabel } from '@/constants/labels';
import { FONT_SIZE, FONT_WEIGHT, RADIUS, SHADOW, SPACING } from '@/constants/theme';
import type { Supplier } from '@/types/supplier.types';
import { getInitials } from '@/utils/format';

const VISIBLE_CATEGORIES = 3;

interface SupplierCardProps {
  supplier: Supplier;
  onPress: (supplier: Supplier) => void;
  onEdit?: (supplier: Supplier) => void;
  onToggleStatus?: (supplier: Supplier) => void;
}

export function SupplierCard({ supplier, onPress, onEdit, onToggleStatus }: SupplierCardProps) {
  return (
    <View style={[styles.card, !supplier.active && styles.cardInactive]}>
      <Pressable
        style={styles.cardContent}
        onPress={() => onPress(supplier)}
        accessibilityRole="button"
        accessibilityLabel={`${supplier.businessName}, ${supplier.documentType} ${supplier.documentNumber}`}
        accessibilityHint="Abre el detalle del proveedor"
      >
        <View style={styles.avatar}>
          <Text style={styles.initials}>{getInitials(supplier.businessName)}</Text>
        </View>
        <View style={styles.info}>
        <Text style={styles.name} numberOfLines={1}>
          {supplier.businessName}
        </Text>
        <View style={styles.row}>
          <StatusBadge label={supplier.documentType} color={COLORS.primary} size="sm" />
          <Text style={styles.detail}>{supplier.documentNumber}</Text>
          {!supplier.active ? <StatusBadge label={ACTIVE_STATUS_LABELS.inactive} color={COLORS.inactive} size="sm" /> : null}
        </View>
        {supplier.contactName ? (
          <View style={styles.row}>
            <Ionicons name="person-outline" size={11} color={COLORS.textMuted} />
            <Text style={styles.detail} numberOfLines={1}>
              {supplier.contactName}
            </Text>
          </View>
        ) : null}
        <View style={styles.row}>
          <Ionicons name="call-outline" size={11} color={COLORS.textMuted} />
          <Text style={styles.detail}>{supplier.phone}</Text>
        </View>
        {supplier.productCategories.length > 0 ? (
          <Text style={styles.detail} numberOfLines={1}>
            {supplier.productCategories.slice(0, VISIBLE_CATEGORIES).map(getCategoryLabel).join(' · ')}
          </Text>
        ) : null}
        </View>
        {!onEdit && !onToggleStatus ? <Ionicons name="chevron-forward" size={16} color={COLORS.textMuted} /> : null}
      </Pressable>
      {onEdit || onToggleStatus ? (
        <View style={styles.actions}>
          {onEdit ? (
            <IconButton
              icon="create-outline"
              accessibilityLabel={`Editar ${supplier.businessName}`}
              onPress={() => onEdit(supplier)}
              color={COLORS.primary}
              size={18}
              style={styles.actionButton}
            />
          ) : null}
          {onToggleStatus ? (
            <IconButton
              icon={supplier.active ? 'ban-outline' : 'refresh-outline'}
              accessibilityLabel={supplier.active ? `Desactivar ${supplier.businessName}` : `Restaurar ${supplier.businessName}`}
              onPress={() => onToggleStatus(supplier)}
              color={supplier.active ? COLORS.error : COLORS.success}
              size={18}
              style={[styles.actionButton, { backgroundColor: supplier.active ? COLORS.errorSoft : COLORS.successSoft }]}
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
    padding: SPACING.md - 2,
    borderWidth: 1,
    borderColor: COLORS.border,
    ...SHADOW.sm,
  },
  cardInactive: { opacity: 0.6, backgroundColor: COLORS.surfaceMuted },
  cardContent: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: SPACING.sm + SPACING.xs },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.primarySoft,
    justifyContent: 'center',
    alignItems: 'center',
  },
  initials: { fontSize: FONT_SIZE.lg, fontWeight: FONT_WEIGHT.extrabold, color: COLORS.primary },
  info: { flex: 1, gap: 3 },
  name: { fontSize: FONT_SIZE.md, fontWeight: FONT_WEIGHT.bold, color: COLORS.textPrimary },
  row: { flexDirection: 'row', alignItems: 'center', gap: SPACING.xs, flexWrap: 'wrap' },
  detail: { fontSize: FONT_SIZE.xs + 1, color: COLORS.textMuted },
  actions: { gap: SPACING.xs },
  actionButton: { backgroundColor: COLORS.primarySoft, borderRadius: RADIUS.sm, minWidth: 36, minHeight: 36 },
});
