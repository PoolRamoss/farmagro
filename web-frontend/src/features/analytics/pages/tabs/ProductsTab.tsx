import { useId } from 'react';
import { formatCurrency, formatDate } from '../../../../shared/utils/format';
import BarList from '../../components/charts/BarList';
import { formatInteger } from '../../components/charts/chart.types';
import DonutChart from '../../components/charts/DonutChart';
import AnalyticsTable from '../../components/AnalyticsTable';
import ChartCard from '../../components/ChartCard';
import StatCard from '../../components/StatCard';
import { EXPIRY_DAY_OPTIONS, STOCK_THRESHOLD_OPTIONS, useProductsIndicators } from '../../hooks/useProductsIndicators';
import type { CriticalStockItem, ExpiringLot, TrafficLight } from '../../types/analytics.types';
import { categoryLabel, colorAt, toxicityLabel } from '../../utils/analyticsLabels';
import { formatPercent, toChartData } from '../../utils/chartData';
import styles from '../../Analytics.module.css';

const TRAFFIC_LIGHT: Record<TrafficLight, { label: string; className: string }> = {
  RED: { label: 'Crítico', className: styles.pillRed },
  ORANGE: { label: 'Alerta', className: styles.pillOrange },
  YELLOW: { label: 'Vigilar', className: styles.pillYellow },
};

export default function ProductsTab() {
  const data = useProductsIndicators();
  const thresholdId = useId();
  const expiryId = useId();
  const stockValue = data.stockValue.data;

  return (
    <>
      <div className={styles.statsGrid}>
        <StatCard icon="💎" label="Valor del inventario" status={data.stockValue.status}
          value={formatCurrency(stockValue?.totalValue ?? 0)} hint="Stock valorizado a precio de venta" />
        <StatCard icon="📜" label="Productos con licencia" status={data.license.status}
          value={formatPercent(data.license.data?.licensedPercentage ?? 0)}
          hint={`${formatInteger(data.license.data?.licensedCount ?? 0)} de ${formatInteger(data.license.data?.total ?? 0)} productos`} />
        <StatCard icon="⚠️" label="Presentaciones con stock crítico" status={data.criticalStock.status}
          value={formatInteger(data.criticalStock.data?.totalCritical ?? 0)} hint={`Por debajo de ${data.threshold} unidades`} />
        <StatCard icon="⏳" label="Lotes críticos por vencer" status={data.expiringLots.status}
          value={formatInteger(data.expiringLots.data?.summary.RED ?? 0)} hint={`En los próximos ${data.expiryDays} días`} />
      </div>

      <div className={styles.cardsGrid}>
        <ChartCard title="Nivel de toxicidad" subtitle="Productos activos por categoría toxicológica" resource={data.toxicity}
          isEmpty={!data.toxicity.data?.items.length}
          exportRows={data.toxicity.data?.items.map((item) => ({ toxicity: toxicityLabel(item.key), products: item.total }))}
          exportFileName="productos-por-toxicidad">
          {data.toxicity.data && (
            <DonutChart title="Productos por nivel de toxicidad" data={toChartData(data.toxicity.data.items, toxicityLabel)}
              centerValue={formatInteger(data.toxicity.data.total)} centerLabel="productos" />
          )}
        </ChartCard>

        <ChartCard title="Productos por categoría" subtitle="Distribución del catálogo agroquímico" resource={data.categories}
          isEmpty={!data.categories.data?.items.length}
          exportRows={data.categories.data?.items.map((item) => ({ category: categoryLabel(item.key), products: item.total }))}
          exportFileName="productos-por-categoria">
          {data.categories.data && <BarList title="Productos por categoría" data={toChartData(data.categories.data.items, categoryLabel)} />}
        </ChartCard>

        <ChartCard wide title="Valor del inventario por categoría" subtitle="Stock por precio de venta" resource={data.stockValue}
          isEmpty={!stockValue?.byCategory.length}
          exportRows={stockValue?.byCategory.map((item) => ({ category: categoryLabel(item.category), value: item.value }))}
          exportFileName="valor-inventario-por-categoria">
          {stockValue && (
            <BarList title="Valor del inventario por categoría" formatValue={formatCurrency}
              data={stockValue.byCategory.map((item, index) => ({
                key: item.category, label: categoryLabel(item.category), value: item.value, color: colorAt(index),
              }))} />
          )}
        </ChartCard>

        <ChartCard wide title="Stock crítico" subtitle="Presentaciones que requieren reposición" resource={data.criticalStock}
          isEmpty={false}
          exportRows={data.criticalStock.data?.items.map((item) => ({
            product: item.product, presentation: item.presentation, stock: item.stock, threshold: item.threshold,
          }))}
          exportFileName="stock-critico">
          <div className={styles.controlRow}>
            <label htmlFor={thresholdId}>Umbral de stock:</label>
            <select id={thresholdId} className={styles.controlSelect} value={data.threshold}
              onChange={(event) => data.setThreshold(Number(event.target.value))}>
              {STOCK_THRESHOLD_OPTIONS.map((value) => <option key={value} value={value}>{value} unidades</option>)}
            </select>
          </div>
          {data.criticalStock.data && (
            data.criticalStock.data.items.length === 0
              ? <p className={styles.cardState}>Ninguna presentación está por debajo del umbral.</p>
              : (
                <AnalyticsTable<CriticalStockItem>
                  caption="Presentaciones con stock crítico"
                  rows={data.criticalStock.data.items}
                  getRowKey={(item) => `${item.productId}-${item.presentation}`}
                  columns={[
                    { key: 'product', header: 'Producto', render: (item) => item.product },
                    { key: 'presentation', header: 'Presentación', render: (item) => item.presentation },
                    { key: 'stock', header: 'Stock', align: 'right', render: (item) => formatInteger(item.stock) },
                    { key: 'threshold', header: 'Umbral', align: 'right', render: (item) => formatInteger(item.threshold) },
                  ]}
                />
              )
          )}
        </ChartCard>

        <ChartCard wide title="Lotes por vencer" subtitle="Semáforo FEFO: primero en vencer, primero en salir" resource={data.expiringLots}
          isEmpty={false}
          exportRows={data.expiringLots.data?.lots.map((lot) => ({
            product: lot.product, batch: lot.batch, stock: lot.stock, expires: lot.expires,
            daysRemaining: lot.daysRemaining, trafficLight: TRAFFIC_LIGHT[lot.trafficLight].label,
          }))}
          exportFileName="lotes-por-vencer">
          <div className={styles.controlRow}>
            <label htmlFor={expiryId}>Horizonte:</label>
            <select id={expiryId} className={styles.controlSelect} value={data.expiryDays}
              onChange={(event) => data.setExpiryDays(Number(event.target.value))}>
              {EXPIRY_DAY_OPTIONS.map((days) => <option key={days} value={days}>{days} días</option>)}
            </select>
          </div>
          {data.expiringLots.data && (
            data.expiringLots.data.lots.length === 0
              ? <p className={styles.cardState}>No hay lotes que venzan en este horizonte.</p>
              : (
                <AnalyticsTable<ExpiringLot>
                  caption="Lotes por vencer"
                  rows={data.expiringLots.data.lots}
                  getRowKey={(lot) => `${lot.productId}-${lot.batch}`}
                  columns={[
                    { key: 'product', header: 'Producto', render: (lot) => lot.product },
                    { key: 'batch', header: 'Lote', render: (lot) => lot.batch },
                    { key: 'stock', header: 'Stock', align: 'right', render: (lot) => formatInteger(lot.stock) },
                    { key: 'expires', header: 'Vence', render: (lot) => formatDate(lot.expires) },
                    { key: 'days', header: 'Días', align: 'right', render: (lot) => lot.daysRemaining },
                    {
                      key: 'light', header: 'Semáforo', render: (lot) => (
                        <span className={`${styles.pill} ${TRAFFIC_LIGHT[lot.trafficLight].className}`}>{TRAFFIC_LIGHT[lot.trafficLight].label}</span>
                      ),
                    },
                  ]}
                />
              )
          )}
        </ChartCard>
      </div>
    </>
  );
}
