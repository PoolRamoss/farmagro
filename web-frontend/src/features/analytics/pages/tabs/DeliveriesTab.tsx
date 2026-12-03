import { formatCurrency, formatDate } from '../../../../shared/utils/format';
import BarList from '../../components/charts/BarList';
import { formatInteger } from '../../components/charts/chart.types';
import ColumnChart from '../../components/charts/ColumnChart';
import DonutChart from '../../components/charts/DonutChart';
import AnalyticsTable from '../../components/AnalyticsTable';
import ChartCard from '../../components/ChartCard';
import StatCard from '../../components/StatCard';
import { useAnalyticsRange } from '../../hooks/useAnalyticsRange';
import { useDeliveriesIndicators } from '../../hooks/useDeliveriesIndicators';
import type { LateDelivery } from '../../types/analytics.types';
import { colorAt, deliveryStatusColor, deliveryStatusLabel, deliveryTypeLabel } from '../../utils/analyticsLabels';
import { formatPercent, toChartData } from '../../utils/chartData';
import styles from '../../Analytics.module.css';

export default function DeliveriesTab() {
  const { range } = useAnalyticsRange();
  const data = useDeliveriesIndicators(range);
  const summary = data.summary.data;
  const fulfillment = data.fulfillment.data;
  const deliveredValue = data.deliveredValue.data;

  return (
    <>
      <div className={styles.statsGrid}>
        <StatCard icon="🚚" label="Total entregas" status={data.summary.status}
          value={formatInteger(summary?.total ?? 0)} hint={`${formatInteger(summary?.onTheWay ?? 0)} en camino`} />
        <StatCard icon="✅" label="Tasa de entrega" status={data.summary.status}
          value={formatPercent(summary?.deliveryRate ?? 0)} hint={`${formatInteger(summary?.delivered ?? 0)} entregadas`} />
        <StatCard icon="⏱️" label="Entregas a tiempo" status={data.fulfillment.status}
          value={formatPercent(fulfillment?.onTimeRate ?? 0)}
          hint={`Atraso promedio: ${(fulfillment?.averageDelayDays ?? 0).toFixed(1)} días`} />
        <StatCard icon="🚨" label="Entregas atrasadas" status={data.late.status}
          value={formatInteger(data.late.data?.length ?? 0)} hint="Pendientes con fecha vencida" />
      </div>

      <div className={styles.cardsGrid}>
        <ChartCard title="Entregas por estado" subtitle="Situación actual de los despachos" resource={data.byStatus}
          isEmpty={!data.byStatus.data?.items.length}
          exportRows={data.byStatus.data?.items.map((item) => ({ status: deliveryStatusLabel(item.key), deliveries: item.total }))}
          exportFileName="entregas-por-estado">
          {data.byStatus.data && (
            <ColumnChart title="Entregas por estado" data={toChartData(data.byStatus.data.items, deliveryStatusLabel, deliveryStatusColor)} />
          )}
        </ChartCard>

        <ChartCard title="Tipo de entrega" subtitle="Delivery, recojo en tienda o courier" resource={data.byType}
          isEmpty={!data.byType.data?.items.length}
          exportRows={data.byType.data?.items.map((item) => ({ type: deliveryTypeLabel(item.key), deliveries: item.total }))}
          exportFileName="entregas-por-tipo">
          {data.byType.data && (
            <DonutChart title="Entregas por tipo" data={toChartData(data.byType.data.items, deliveryTypeLabel)}
              centerValue={formatInteger(data.byType.data.total)} centerLabel="entregas" />
          )}
        </ChartCard>

        <ChartCard title="Entregas por departamento" subtitle="Programadas en el rango seleccionado" resource={data.byDepartment}
          isEmpty={!data.byDepartment.data?.items.length} emptyMessage="No hay entregas programadas en este rango."
          exportRows={data.byDepartment.data?.items.map((item) => ({ department: item.key, deliveries: item.total }))}
          exportFileName="entregas-por-departamento">
          {data.byDepartment.data && <BarList title="Entregas por departamento" data={toChartData(data.byDepartment.data.items, (key) => key)} />}
        </ChartCard>

        <ChartCard title="Valor entregado por departamento" subtitle="Monto de ventas ya entregadas" resource={data.deliveredValue}
          isEmpty={!deliveredValue?.byDepartment.length}
          exportRows={deliveredValue?.byDepartment.map((item) => ({ department: item.department, amount: item.amount }))}
          exportFileName="valor-entregado-por-departamento">
          {deliveredValue && (
            <>
              <BarList title="Valor entregado por departamento" formatValue={formatCurrency}
                data={deliveredValue.byDepartment.map((item, index) => ({
                  key: item.department, label: item.department, value: item.amount, color: colorAt(index),
                }))} />
              <p className={styles.cardSubtitle}>Total entregado: {formatCurrency(deliveredValue.totalAmount)}</p>
            </>
          )}
        </ChartCard>

        <ChartCard wide title="Entregas atrasadas" subtitle="Pendientes o en camino con fecha programada vencida" resource={data.late}
          isEmpty={!data.late.data?.length} emptyMessage="No hay entregas atrasadas. ¡Todo al día!"
          exportRows={data.late.data?.map((delivery) => ({
            delivery: delivery.idDelivery, invoice: delivery.invoiceNumber, department: delivery.department,
            district: delivery.district, status: deliveryStatusLabel(delivery.status), scheduled: delivery.scheduledDate, daysLate: delivery.daysLate,
          }))}
          exportFileName="entregas-atrasadas">
          {data.late.data && (
            <AnalyticsTable<LateDelivery>
              caption="Entregas atrasadas"
              rows={data.late.data}
              getRowKey={(delivery) => String(delivery.idDelivery)}
              columns={[
                { key: 'id', header: 'Entrega', render: (delivery) => `#${delivery.idDelivery}` },
                { key: 'invoice', header: 'Comprobante', render: (delivery) => delivery.invoiceNumber },
                { key: 'place', header: 'Destino', render: (delivery) => `${delivery.district}, ${delivery.department}` },
                { key: 'status', header: 'Estado', render: (delivery) => deliveryStatusLabel(delivery.status) },
                { key: 'scheduled', header: 'Programada', render: (delivery) => formatDate(delivery.scheduledDate) },
                {
                  key: 'late', header: 'Días de atraso', align: 'right', render: (delivery) => (
                    <span className={`${styles.pill} ${delivery.daysLate > 7 ? styles.pillRed : styles.pillOrange}`}>{delivery.daysLate}</span>
                  ),
                },
              ]}
            />
          )}
        </ChartCard>
      </div>
    </>
  );
}
