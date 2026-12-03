import React, { useMemo, useState } from 'react';
import { FlatList, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { AppButton, AppHeader, ChipGroup, EmptyState, ErrorState, InlineAlert, LoadingState, SearchBar, type ChipOption } from '@/components/common';
import { COLORS } from '@/constants/colors';
import { TRANSACTION_STATUS_LABELS } from '@/constants/labels';
import { FONT_SIZE, FONT_WEIGHT, LIST_BOTTOM_PADDING, SPACING } from '@/constants/theme';
import { KpiGrid } from '@/features/reports/components/kpi-grid';
import { ReportHeader } from '@/features/reports/components/report-header';
import { SalesTableHeader, SalesTableRow } from '@/features/reports/components/sales-table';
import { StatisticsSection } from '@/features/reports/components/statistics-section';
import { useCsvExport } from '@/features/reports/hooks/use-csv-export';
import { useReportSources } from '@/features/reports/hooks/use-report-sources';
import { formatIssuedAt } from '@/features/reports/utils/issued-at';
import {
  buildGeneralKpis,
  buildSalesStatistics,
  filterSalesRows,
  type SalesStatusFilter,
} from '@/features/reports/utils/sales-statistics';
import { pluralize } from '@/utils/search';

const STATUS_OPTIONS: ChipOption<SalesStatusFilter>[] = [
  { value: 'all', label: 'Todas' },
  { value: 'PAID', label: TRANSACTION_STATUS_LABELS.PAID, color: COLORS.success },
  { value: 'PENDING', label: TRANSACTION_STATUS_LABELS.PENDING, color: COLORS.warning },
  { value: 'CANCELLED', label: TRANSACTION_STATUS_LABELS.CANCELLED, color: COLORS.error },
];

/** Admin reports: general KPIs, statistics, a detailed sales table and CSV export. */
export default function AdminReportsScreen() {
  const { data, loading, error, refreshing, refetch, refresh } = useReportSources();
  const csv = useCsvExport();
  const [statusFilter, setStatusFilter] = useState<SalesStatusFilter>('all');
  const [query, setQuery] = useState('');
  const [issuedAt] = useState(() => formatIssuedAt());

  const kpis = useMemo(
    () => buildGeneralKpis(data.sales, data.deliveries, data.persons, data.products, data.failed),
    [data.sales, data.deliveries, data.persons, data.products, data.failed],
  );
  const productNames = useMemo(() => new Map(data.products.map((product) => [product.id, product.name])), [data.products]);
  const statistics = useMemo(
    () => buildSalesStatistics(data.sales, productNames, data.failed),
    [data.sales, productNames, data.failed],
  );
  const rows = useMemo(() => filterSalesRows(data.sales, statusFilter, query), [data.sales, statusFilter, query]);
  const ready = !loading && !error;
  const failedMessage = data.failedSections.length > 0 ? `No se pudo cargar: ${data.failedSections.join(', ')}. Los datos de esas secciones aparecen vacíos.` : null;

  return (
    <View style={styles.root}>
      <AppHeader title="Reportes" subtitle="Ventas y estadísticas" />
      <FlatList
        data={ready ? rows : []}
        keyExtractor={(sale) => String(sale.id)}
        renderItem={({ item, index }) => <SalesTableRow sale={item} striped={index % 2 === 1} />}
        contentContainerStyle={styles.list}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} colors={[COLORS.primary]} />}
        showsVerticalScrollIndicator={false}
        ListHeaderComponent={
          <View style={styles.header}>
            {loading ? <LoadingState message="Generando reporte..." /> : null}
            {!loading && error ? <ErrorState message={error} onRetry={refetch} /> : null}
            {ready ? (
              <>
                <ReportHeader issuedAt={issuedAt} />
                <InlineAlert message={failedMessage} />
                <KpiGrid kpis={kpis} />
                <StatisticsSection statistics={statistics} />
                <Text style={styles.sectionTitle} accessibilityRole="header">
                  Detalle de ventas
                </Text>
                <SearchBar value={query} onChangeText={setQuery} placeholder="Buscar por número de factura" accessibilityLabel="Buscar por número de factura" />
                <ChipGroup label="Filtrar ventas por estado" options={STATUS_OPTIONS} value={statusFilter} onChange={setStatusFilter} scrollable />
                <Text style={styles.count} accessibilityLiveRegion="polite">
                  Mostrando {pluralize(rows.length, 'registro', 'registros')} de {data.sales.length}
                </Text>
                <AppButton
                  label="Exportar CSV"
                  icon="download-outline"
                  onPress={() => void csv.exportSales(rows)}
                  loading={csv.exporting}
                  disabled={rows.length === 0}
                  accessibilityHint="Genera un archivo CSV con las filas mostradas y abre el menú para compartirlo"
                />
                <AppButton
                  label="Exportar KPIs (CSV)"
                  icon="stats-chart-outline"
                  variant="outline"
                  onPress={() => void csv.exportKpis(kpis)}
                  loading={csv.exporting}
                  accessibilityHint="Genera un CSV con los indicadores generales; los no disponibles quedan vacíos"
                />
                <InlineAlert message={csv.error} onDismiss={csv.clearError} />
                <SalesTableHeader />
              </>
            ) : null}
          </View>
        }
        ListEmptyComponent={
          ready ? <EmptyState icon="receipt-outline" title="Sin ventas" subtitle="No hay ventas para los filtros aplicados." /> : null
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.background },
  list: { padding: SPACING.md, paddingBottom: LIST_BOTTOM_PADDING },
  header: { gap: SPACING.sm, marginBottom: SPACING.xs },
  sectionTitle: { fontSize: FONT_SIZE.lg, fontWeight: FONT_WEIGHT.bold, color: COLORS.textPrimary, marginTop: SPACING.sm },
  count: { fontSize: FONT_SIZE.sm, color: COLORS.textMuted, fontWeight: FONT_WEIGHT.semibold },
});
