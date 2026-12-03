import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { IconButton } from '@/components/common';
import { COLORS } from '@/constants/colors';
import { FONT_SIZE, FONT_WEIGHT, RADIUS, SPACING } from '@/constants/theme';
import { formatCurrency } from '@/utils/format';
import { lineSubtotal, type CartLine } from '../utils/sale-draft';

interface CartListProps {
  lines: CartLine[];
  onChangeQuantity: (key: string, delta: number) => void;
  onRemove: (key: string) => void;
  /** Locks every line while the sale is being sent, so what is saved is what the seller saw. */
  disabled?: boolean;
}

export function CartList({ lines, onChangeQuantity, onRemove, disabled = false }: CartListProps) {
  return (
    <View>
      {lines.map((line) => (
        <View key={line.key} style={styles.row}>
          <View style={styles.info}>
            <Text style={styles.name} numberOfLines={1}>
              {line.productName}
            </Text>
            <Text style={styles.subtitle}>
              {line.presentationLabel} — {formatCurrency(line.unitPrice)}
            </Text>
          </View>
          <View style={styles.quantity}>
            <IconButton
              icon="remove"
              accessibilityLabel={`Quitar una unidad de ${line.productName}`}
              onPress={() => onChangeQuantity(line.key, -1)}
              disabled={disabled || line.quantity <= 1}
              size={16}
              style={styles.quantityButton}
            />
            <Text style={styles.quantityText} accessibilityLabel={`Cantidad ${line.quantity}`}>
              {line.quantity}
            </Text>
            <IconButton
              icon="add"
              accessibilityLabel={`Agregar una unidad de ${line.productName}`}
              onPress={() => onChangeQuantity(line.key, 1)}
              disabled={disabled || line.quantity >= line.availableStock}
              size={16}
              style={styles.quantityButton}
            />
          </View>
          <Text style={styles.subtotal}>{formatCurrency(lineSubtotal(line))}</Text>
          <IconButton
            icon="trash-outline"
            accessibilityLabel={`Eliminar ${line.productName} del carrito`}
            onPress={() => onRemove(line.key)}
            disabled={disabled}
            color={COLORS.error}
            size={18}
          />
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: SPACING.sm,
    paddingVertical: SPACING.sm,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  info: { flexGrow: 1, flexBasis: 140 },
  name: { fontSize: FONT_SIZE.md, fontWeight: FONT_WEIGHT.semibold, color: COLORS.textPrimary },
  subtitle: { fontSize: FONT_SIZE.xs + 1, color: COLORS.textMuted },
  quantity: { flexDirection: 'row', alignItems: 'center', gap: SPACING.xs },
  quantityButton: { backgroundColor: COLORS.background, borderRadius: RADIUS.sm, minWidth: 36, minHeight: 36 },
  quantityText: { minWidth: 24, textAlign: 'center', fontSize: FONT_SIZE.md, fontWeight: FONT_WEIGHT.bold, color: COLORS.textPrimary },
  subtotal: { fontSize: FONT_SIZE.md, fontWeight: FONT_WEIGHT.bold, color: COLORS.primary },
});
