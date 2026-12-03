import React from 'react';
import { StyleSheet, View } from 'react-native';
import type { GeneralKpis } from '../report.types';
import { SummaryCard } from '@/components/common';
import { COLORS } from '@/constants/colors';
import { SPACING } from '@/constants/theme';
import { formatCurrency } from '@/utils/format';

export const UNAVAILABLE_LABEL = 'No disponible';

/** `null` means the source failed to load; a real 0 is still shown as 0. */
const show = (value: number | null, format: (n: number) => string = String) =>
  value === null ? UNAVAILABLE_LABEL : format(value);

export function KpiGrid({ kpis }: { kpis: GeneralKpis }) {
  return (
    <View style={styles.grid}>
      <SummaryCard icon="receipt" color={COLORS.primary} label="Total de ventas" value={show(kpis.totalSales)} />
      <SummaryCard icon="cash" color={COLORS.success} label="Ingresos (pagadas)" value={show(kpis.revenue, formatCurrency)} />
      <SummaryCard icon="time" color={COLORS.warning} label="Ventas pendientes" value={show(kpis.pendingSales)} />
      <SummaryCard icon="close-circle" color={COLORS.error} label="Ventas anuladas" value={show(kpis.cancelledSales)} />
      <SummaryCard icon="bicycle" color={COLORS.info} label="Entregas activas" value={show(kpis.activeDeliveries)} />
      <SummaryCard icon="people" color={COLORS.primary} label="Personas activas" value={show(kpis.activePersons)} />
      <SummaryCard icon="leaf" color={COLORS.success} label="Productos activos" value={show(kpis.activeProducts)} />
    </View>
  );
}

const styles = StyleSheet.create({ grid: { flexDirection: 'row', flexWrap: 'wrap', gap: SPACING.sm } });
