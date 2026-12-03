import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { COLORS, TRANSACTION_STATUS_COLORS } from '@/constants/colors';
import { PAYMENT_METHOD_LABELS, SALES_CHANNEL_LABELS, TRANSACTION_STATUS_LABELS } from '@/constants/labels';
import { FONT_SIZE, FONT_WEIGHT, SPACING } from '@/constants/theme';
import type { Sale } from '@/types/sale.types';
import { formatCurrency, formatDate } from '@/utils/format';
import { useSalesTableLayout } from '../hooks/use-sales-table-layout';

const MISSING = '—';

/**
 * Responsive sales table: the six columns are only drawn when the window is at least SALES_TABLE_MIN_WIDTH wide
 * (utils/sales-table-layout.ts). On a phone, in a narrow web window or with a large system font, each sale becomes a
 * stacked card whose text wraps, so no invoice, amount or label is cut. The fixed flex ratios keep the columns aligned
 * between the header and every row.
 */
const COLUMNS = {
  invoice: 1.6,
  date: 1.2,
  total: 1.3,
  status: 1.3,
  payment: 1.3,
  channel: 1.1,
} as const;

/** Column titles; the stacked cards label their own values, so the header is only drawn with the columns. */
export function SalesTableHeader() {
  const layout = useSalesTableLayout();
  if (layout === 'stacked') return null;
  return (
    <View style={[styles.row, styles.headerRow]} accessibilityRole="header">
      <Text style={[styles.cell, styles.headerText, { flex: COLUMNS.invoice }]}>Factura</Text>
      <Text style={[styles.cell, styles.headerText, { flex: COLUMNS.date }]}>Fecha</Text>
      <Text style={[styles.cell, styles.headerText, styles.right, { flex: COLUMNS.total }]}>Total</Text>
      <Text style={[styles.cell, styles.headerText, { flex: COLUMNS.status }]}>Estado</Text>
      <Text style={[styles.cell, styles.headerText, { flex: COLUMNS.payment }]}>Pago</Text>
      <Text style={[styles.cell, styles.headerText, { flex: COLUMNS.channel }]}>Canal</Text>
    </View>
  );
}

/** One sale: a row of six columns on wide screens, a stacked card with wrapping text on narrow ones. */
export function SalesTableRow({ sale, striped }: { sale: Sale; striped: boolean }) {
  const layout = useSalesTableLayout();
  const date = formatDate(sale.saleDate);
  const total = formatCurrency(sale.total);
  const status = TRANSACTION_STATUS_LABELS[sale.status];
  const statusColor = { color: TRANSACTION_STATUS_COLORS[sale.status] };
  const payment = sale.paymentMethod ? PAYMENT_METHOD_LABELS[sale.paymentMethod] : MISSING;
  const channel = sale.salesChannel ? SALES_CHANNEL_LABELS[sale.salesChannel] : MISSING;
  const accessibilityLabel = `Factura ${sale.invoiceNumber}, ${date}, total ${total}, ${status}, pago ${payment}, canal ${channel}`;

  if (layout === 'stacked') {
    return (
      <View style={[styles.card, striped && styles.stripe]} accessible accessibilityLabel={accessibilityLabel}>
        <View style={styles.cardLine}>
          <Text style={[styles.cardText, styles.strong, styles.grow]}>{sale.invoiceNumber}</Text>
          <Text style={[styles.cardText, styles.strong]}>{total}</Text>
        </View>
        <Text style={styles.cardText}>
          {date} · <Text style={statusColor}>{status}</Text>
        </Text>
        <Text style={styles.cardText}>
          Pago: {payment} · Canal: {channel}
        </Text>
      </View>
    );
  }

  return (
    <View style={[styles.row, striped && styles.stripe]} accessible accessibilityLabel={accessibilityLabel}>
      <Text style={[styles.cell, styles.strong, { flex: COLUMNS.invoice }]} numberOfLines={1}>
        {sale.invoiceNumber}
      </Text>
      <Text style={[styles.cell, { flex: COLUMNS.date }]} numberOfLines={1}>
        {date}
      </Text>
      <Text style={[styles.cell, styles.right, { flex: COLUMNS.total }]} numberOfLines={1}>
        {total}
      </Text>
      <Text style={[styles.cell, statusColor, { flex: COLUMNS.status }]} numberOfLines={1}>
        {status}
      </Text>
      <Text style={[styles.cell, { flex: COLUMNS.payment }]} numberOfLines={1}>
        {payment}
      </Text>
      <Text style={[styles.cell, { flex: COLUMNS.channel }]} numberOfLines={1}>
        {channel}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: SPACING.sm,
    paddingHorizontal: SPACING.xs,
    backgroundColor: COLORS.white,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  card: {
    gap: 2,
    paddingVertical: SPACING.sm,
    paddingHorizontal: SPACING.sm,
    backgroundColor: COLORS.white,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  cardLine: { flexDirection: 'row', alignItems: 'baseline', gap: SPACING.sm },
  headerRow: { backgroundColor: COLORS.primary, borderBottomColor: COLORS.primary },
  stripe: { backgroundColor: COLORS.background },
  cell: { fontSize: FONT_SIZE.xs, color: COLORS.textSecondary, paddingHorizontal: 2 },
  cardText: { fontSize: FONT_SIZE.sm, color: COLORS.textSecondary },
  headerText: { color: COLORS.white, fontWeight: FONT_WEIGHT.bold },
  strong: { fontWeight: FONT_WEIGHT.semibold, color: COLORS.textPrimary },
  grow: { flex: 1 },
  right: { textAlign: 'right' },
});
