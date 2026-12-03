import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { StatusBadge } from '@/components/common/status-badge';
import { COLORS, TRANSACTION_STATUS_COLORS, withAlpha } from '@/constants/colors';
import {
  PAYMENT_METHOD_LABELS,
  SALES_CHANNEL_LABELS,
  TRANSACTION_STATUS_LABELS,
  VOUCHER_TYPE_LABELS,
} from '@/constants/labels';
import { FONT_SIZE, FONT_WEIGHT, RADIUS, SHADOW, SPACING } from '@/constants/theme';
import type { Sale } from '@/types/sale.types';
import { formatCurrency, formatDate } from '@/utils/format';
import type { SaleAction } from '../hooks/use-sale-actions';

interface SaleCardProps {
  sale: Sale;
  /** Shows pay/cancel buttons while the sale is pending. */
  onAction?: (sale: Sale, action: SaleAction) => void;
  actionsDisabled?: boolean;
  /** Makes the header a toggle that reveals `children`. */
  expanded?: boolean;
  onToggleExpanded?: (sale: Sale) => void;
  children?: React.ReactNode;
}

export function SaleCard({ sale, onAction, actionsDisabled = false, expanded = false, onToggleExpanded, children }: SaleCardProps) {
  const statusColor = TRANSACTION_STATUS_COLORS[sale.status];
  const summary = [
    formatDate(sale.saleDate),
    sale.paymentMethod ? PAYMENT_METHOD_LABELS[sale.paymentMethod] : undefined,
    sale.salesChannel ? SALES_CHANNEL_LABELS[sale.salesChannel] : undefined,
    sale.voucherType ? VOUCHER_TYPE_LABELS[sale.voucherType] : undefined,
  ]
    .filter(Boolean)
    .join(' · ');

  const header = (
    <View style={styles.header}>
      <View style={[styles.icon, { backgroundColor: withAlpha(statusColor, '18') }]}>
        <Ionicons name="receipt-outline" size={18} color={statusColor} />
      </View>
      <View style={styles.headerInfo}>
        <Text style={styles.invoice}>{sale.invoiceNumber}</Text>
        <Text style={styles.summary}>{summary}</Text>
      </View>
      <View style={styles.headerRight}>
        <Text style={styles.total}>{formatCurrency(sale.total)}</Text>
        <StatusBadge label={TRANSACTION_STATUS_LABELS[sale.status]} color={statusColor} size="sm" />
      </View>
      {onToggleExpanded ? <Ionicons name={expanded ? 'chevron-up' : 'chevron-down'} size={16} color={COLORS.textMuted} /> : null}
    </View>
  );

  return (
    <View style={styles.card}>
      {onToggleExpanded ? (
        <TouchableOpacity
          onPress={() => onToggleExpanded(sale)}
          activeOpacity={0.8}
          accessibilityRole="button"
          accessibilityLabel={`Venta ${sale.invoiceNumber}, ${formatCurrency(sale.total)}, ${TRANSACTION_STATUS_LABELS[sale.status]}`}
          accessibilityHint={expanded ? 'Oculta el detalle' : 'Muestra el detalle'}
          accessibilityState={{ expanded }}
        >
          {header}
        </TouchableOpacity>
      ) : (
        header
      )}
      {expanded ? children : null}
      {onAction && sale.status === 'PENDING' ? (
        <View style={styles.actions}>
          <SaleActionButton label="Pagar" icon="checkmark-circle-outline" color={COLORS.success} disabled={actionsDisabled} onPress={() => onAction(sale, 'pay')} saleLabel={sale.invoiceNumber} />
          <SaleActionButton label="Anular" icon="ban-outline" color={COLORS.error} disabled={actionsDisabled} onPress={() => onAction(sale, 'cancel')} saleLabel={sale.invoiceNumber} />
        </View>
      ) : null}
    </View>
  );
}

interface SaleActionButtonProps {
  label: string;
  saleLabel: string;
  icon: keyof typeof Ionicons.glyphMap;
  color: string;
  disabled: boolean;
  onPress: () => void;
}

function SaleActionButton({ label, saleLabel, icon, color, disabled, onPress }: SaleActionButtonProps) {
  return (
    <TouchableOpacity
      style={[styles.actionButton, { borderColor: color, backgroundColor: withAlpha(color, '15') }, disabled && styles.disabled]}
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={`${label} la venta ${saleLabel}`}
      accessibilityState={{ disabled }}
    >
      <Ionicons name={icon} size={16} color={color} />
      <Text style={[styles.actionText, { color }]}>{label}</Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    overflow: 'hidden',
    ...SHADOW.sm,
  },
  header: { flexDirection: 'row', alignItems: 'center', gap: SPACING.sm, padding: SPACING.md },
  icon: { width: 40, height: 40, borderRadius: RADIUS.md, justifyContent: 'center', alignItems: 'center' },
  headerInfo: { flex: 1 },
  invoice: { fontSize: FONT_SIZE.md, fontWeight: FONT_WEIGHT.bold, color: COLORS.textPrimary },
  summary: { fontSize: FONT_SIZE.xs + 1, color: COLORS.textMuted, marginTop: 2 },
  headerRight: { alignItems: 'flex-end', gap: SPACING.xs },
  total: { fontSize: FONT_SIZE.md, fontWeight: FONT_WEIGHT.extrabold, color: COLORS.primary },
  actions: { flexDirection: 'row', gap: SPACING.sm, paddingHorizontal: SPACING.md, paddingBottom: SPACING.md },
  actionButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: SPACING.xs,
    minHeight: 40,
    borderRadius: RADIUS.md,
    borderWidth: 1.5,
  },
  actionText: { fontSize: FONT_SIZE.sm, fontWeight: FONT_WEIGHT.bold },
  disabled: { opacity: 0.5 },
});
