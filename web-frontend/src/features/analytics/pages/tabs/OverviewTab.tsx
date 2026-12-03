import { formatCurrency } from '../../../../shared/utils/format';
import BarList from '../../components/charts/BarList';
import { formatInteger } from '../../components/charts/chart.types';
import ColumnChart from '../../components/charts/ColumnChart';
import DonutChart from '../../components/charts/DonutChart';
import ChartCard from '../../components/ChartCard';
import StatCard from '../../components/StatCard';
import { useAnalyticsRange } from '../../hooks/useAnalyticsRange';
import { OVERVIEW_EXPIRY_DAYS, OVERVIEW_STOCK_THRESHOLD, useOverviewIndicators } from '../../hooks/useOverviewIndicators';
import { channelLabel, paymentMethodLabel, transactionStatusColor, transactionStatusLabel } from '../../utils/analyticsLabels';
import { formatPercent, ratio, toChartData, topShare } from '../../utils/chartData';
import { percentChange } from '../../utils/periods';
import styles from '../../Analytics.module.css';

export default function OverviewTab() {
  const { range } = useAnalyticsRange();
  const data = useOverviewIndicators(range);
  const sales = data.salesComparison.data;
  const purchases = data.purchasesComparison.data;
  const channels = data.channels.data;
  const leadChannel = channels ? topShare(channels.items) : undefined;

  return (
    <>
      <div className={styles.statsGrid}>
        <StatCard icon="💰" label="Ventas registradas" status={data.salesComparison.status}
          value={formatCurrency(sales?.current.totalAmount ?? 0)}
          delta={sales ? percentChange(sales.current.totalAmount, sales.previous.totalAmount) : null}
          hint="Sin ventas en el periodo anterior" />
        <StatCard icon="🧾" label="N.º de ventas" status={data.salesComparison.status}
          value={formatInteger(sales?.current.count ?? 0)}
          delta={sales ? percentChange(sales.current.count, sales.previous.count) : null}
          hint="Sin ventas en el periodo anterior" />
        <StatCard icon="🏭" label="Proveedores activos" status={data.supplierRetention.status}
          value={formatInteger(data.supplierRetention.data?.active ?? 0)}
          hint={`${formatPercent(data.supplierRetention.data?.retentionRate ?? 0)} del total`} />
        <StatCard icon="🤝" label="Retención de clientes" status={data.clientRetention.status}
          value={formatPercent(data.clientRetention.data?.retentionRate ?? 0)}
          hint={`${formatInteger(data.clientRetention.data?.activeClients ?? 0)} clientes activos`} />
        <StatCard icon="📦" label="Compras registradas" status={data.purchasesComparison.status}
          value={formatCurrency(purchases?.current.totalAmount ?? 0)}
          delta={purchases ? percentChange(purchases.current.totalAmount, purchases.previous.totalAmount) : null}
          hint="Sin compras en el periodo anterior" />
        <StatCard icon="💎" label="Valor del inventario" status={data.stockValue.status}
          value={formatCurrency(data.stockValue.data?.totalValue ?? 0)} hint="Stock valorizado a precio de venta" />
        <StatCard icon="⚠️" label="Stock crítico" status={data.criticalStock.status}
          value={formatInteger(data.criticalStock.data?.totalCritical ?? 0)}
          hint={`Presentaciones con menos de ${OVERVIEW_STOCK_THRESHOLD} unidades`} />
        <StatCard icon="⏳" label="Lotes por vencer" status={data.expiringLots.status}
          value={formatInteger(data.expiringLots.data?.lots.length ?? 0)}
          hint={`Vencidos o por vencer en ${OVERVIEW_EXPIRY_DAYS} días (${formatInteger(data.expiringLots.data?.summary.RED ?? 0)} ya vencidos)`} />
      </div>

      <div className={styles.cardsGrid}>
        <ChartCard title="Ventas por canal" subtitle="Distribución histórica de ventas" resource={data.channels}
          isEmpty={!channels?.items.length}
          exportRows={channels?.items.map((item) => ({ channel: channelLabel(item.key), sales: item.total, percentage: item.percentage }))}
          exportFileName="ventas-por-canal">
          {channels && (
            <BarList title="Ventas por canal" data={toChartData(channels.items, channelLabel)}
              formatHint={(datum) => formatPercent(ratio(datum.value, channels.total))} />
          )}
        </ChartCard>

        <ChartCard title="Método de pago" subtitle="Preferencias de los clientes" resource={data.paymentMethods}
          isEmpty={!data.paymentMethods.data?.items.length}
          exportRows={data.paymentMethods.data?.items.map((item) => ({ method: paymentMethodLabel(item.key), sales: item.total }))}
          exportFileName="metodos-de-pago">
          {data.paymentMethods.data && (
            <DonutChart title="Ventas por método de pago" data={toChartData(data.paymentMethods.data.items, paymentMethodLabel)}
              centerValue={formatInteger(data.paymentMethods.data.total)} centerLabel="ventas" />
          )}
        </ChartCard>

        <ChartCard wide title="Ventas por estado" subtitle="Pagadas, pendientes y anuladas" resource={data.salesByStatus}
          isEmpty={!data.salesByStatus.data?.items.length}
          exportRows={data.salesByStatus.data?.items.map((item) => ({ status: transactionStatusLabel(item.key), sales: item.total }))}
          exportFileName="ventas-por-estado">
          {data.salesByStatus.data && (
            <ColumnChart title="Ventas por estado"
              data={toChartData(data.salesByStatus.data.items, transactionStatusLabel, transactionStatusColor)} />
          )}
        </ChartCard>

        <ChartCard wide title="Rendimiento comercial" subtitle="Indicadores clave del periodo seleccionado"
          resource={data.salesComparison} isEmpty={false}>
          {sales && (
            <div className={styles.highlightGrid}>
              <div className={styles.highlight}>
                <p className={styles.highlightLabel}>Canal líder</p>
                <p className={styles.highlightValue}>{leadChannel ? channelLabel(leadChannel.key) : '—'}</p>
                <p className={styles.highlightHint}>{leadChannel ? `${formatPercent(leadChannel.percentage)} de las ventas` : 'Sin datos de canal'}</p>
              </div>
              <div className={styles.highlight}>
                <p className={styles.highlightLabel}>Ticket promedio</p>
                <p className={styles.highlightValue}>{formatCurrency(sales.current.averageAmount)}</p>
                <p className={styles.highlightHint}>{formatInteger(sales.current.count)} ventas en el periodo</p>
              </div>
              <div className={styles.highlight}>
                <p className={styles.highlightLabel}>Tasa de pago</p>
                <p className={styles.highlightValue}>{formatPercent(ratio(sales.current.paid, sales.current.count))}</p>
                <p className={styles.highlightHint}>{formatInteger(sales.current.paid)} ventas pagadas</p>
              </div>
              <div className={styles.highlight}>
                <p className={styles.highlightLabel}>Tasa de entrega</p>
                <p className={styles.highlightValue}>{data.deliveries.data ? formatPercent(data.deliveries.data.deliveryRate) : '—'}</p>
                <p className={styles.highlightHint}>{data.deliveries.data ? `${formatInteger(data.deliveries.data.delivered)} entregas completadas` : 'Sin datos de entregas'}</p>
              </div>
            </div>
          )}
        </ChartCard>
      </div>
    </>
  );
}
