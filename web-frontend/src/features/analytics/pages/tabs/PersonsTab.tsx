import { useId } from 'react';
import { RECORD_STATUS_FILTER_LABELS, RECORD_STATUS_FILTERS, isRecordStatusFilter } from '../../../../shared/constants/transactionStatus';
import { onValidOption } from '../../../../shared/utils/formEvents';
import BarList from '../../components/charts/BarList';
import { formatInteger } from '../../components/charts/chart.types';
import ColumnChart from '../../components/charts/ColumnChart';
import DonutChart from '../../components/charts/DonutChart';
import ChartCard from '../../components/ChartCard';
import StatCard from '../../components/StatCard';
import { useCatalogNames } from '../../hooks/useCatalogNames';
import { RECENT_DAY_OPTIONS, usePersonsIndicators } from '../../hooks/usePersonsIndicators';
import { roleLabel } from '../../utils/analyticsLabels';
import { formatPercent, toChartData } from '../../utils/chartData';
import styles from '../../Analytics.module.css';

const MAX_LOCATIONS = 8;

export default function PersonsTab() {
  const data = usePersonsIndicators();
  const { locationName } = useCatalogNames();
  const roleStatusId = useId();
  const recentDaysId = useId();
  const retention = data.retention.data;
  const locations = data.locations.data;

  return (
    <>
      <div className={styles.statsGrid}>
        <StatCard icon="👥" label="Total personas" status={data.documentTypes.status}
          value={formatInteger(data.documentTypes.data?.total ?? 0)} hint="Personal y clientes registrados" />
        <StatCard icon="✅" label="Clientes activos" status={data.retention.status}
          value={formatInteger(retention?.activeClients ?? 0)} hint={`de ${formatInteger(retention?.totalClients ?? 0)} clientes`} />
        <StatCard icon="📈" label="Tasa de retención" status={data.retention.status}
          value={formatPercent(retention?.retentionRate ?? 0)} hint="Clientes activos sobre el total" />
        <StatCard icon="📉" label="Tasa de deserción" status={data.retention.status}
          value={formatPercent(retention?.churnRate ?? 0)} hint={`${formatInteger(retention?.inactiveClients ?? 0)} clientes inactivos`} />
      </div>

      <div className={styles.cardsGrid}>
        <ChartCard title="Tipo de documento" subtitle="Distribución de personas registradas" resource={data.documentTypes}
          isEmpty={!data.documentTypes.data?.items.length}
          exportRows={data.documentTypes.data?.items.map((item) => ({ document: item.key, persons: item.total, percentage: item.percentage }))}
          exportFileName="personas-por-documento">
          {data.documentTypes.data && (
            <DonutChart title="Personas por tipo de documento" data={toChartData(data.documentTypes.data.items, (key) => key)}
              centerValue={formatInteger(data.documentTypes.data.total)} centerLabel="personas" />
          )}
        </ChartCard>

        <ChartCard title="Distribución por rol" subtitle="Usuarios por perfil en el sistema" resource={data.roles}
          isEmpty={!data.roles.data?.items.length}
          exportRows={data.roles.data?.items.map((item) => ({ role: roleLabel(item.key), persons: item.total }))}
          exportFileName="personas-por-rol">
          <div className={styles.controlRow}>
            <label htmlFor={roleStatusId}>Estado:</label>
            <select id={roleStatusId} className={styles.controlSelect} value={data.roleStatus}
              onChange={onValidOption(isRecordStatusFilter, data.setRoleStatus)}>
              {RECORD_STATUS_FILTERS.map((status) => (
                <option key={status} value={status}>{RECORD_STATUS_FILTER_LABELS[status]}</option>
              ))}
            </select>
          </div>
          {data.roles.data && <BarList title="Personas por rol" data={toChartData(data.roles.data.items, roleLabel)} />}
        </ChartCard>

        <ChartCard wide title="Clientes por zona geográfica" subtitle="Concentración de clientes según ubigeo"
          resource={data.locations} isEmpty={!locations?.items.length}
          exportRows={locations?.items.map((item) => ({ ubigeo: item.key, zone: locationName(item.key), clients: item.total }))}
          exportFileName="clientes-por-ubigeo">
          {locations && (
            <>
              <ColumnChart title="Clientes por zona geográfica"
                data={toChartData([...locations.items].sort((a, b) => b.total - a.total).slice(0, MAX_LOCATIONS), locationName)} />
              <p className={styles.cardSubtitle}>{formatInteger(locations.withoutLocation)} clientes sin ubigeo registrado.</p>
            </>
          )}
        </ChartCard>

        <ChartCard wide title="Registros recientes" subtitle={`Altas de los últimos ${data.recentDays} días por rol`}
          resource={data.recent} isEmpty={false}
          exportRows={data.recent.data?.byRole.map((item) => ({ role: roleLabel(item.key), registrations: item.total }))}
          exportFileName="registros-recientes">
          <div className={styles.controlRow}>
            <label htmlFor={recentDaysId}>Periodo:</label>
            <select id={recentDaysId} className={styles.controlSelect} value={data.recentDays}
              onChange={(event) => data.setRecentDays(Number(event.target.value))}>
              {RECENT_DAY_OPTIONS.map((days) => <option key={days} value={days}>{days} días</option>)}
            </select>
          </div>
          {data.recent.data && (
            data.recent.data.byRole.length > 0
              ? <BarList title="Registros recientes por rol" data={toChartData(data.recent.data.byRole, roleLabel)} />
              : <p className={styles.cardState}>No hubo registros en este periodo.</p>
          )}
        </ChartCard>
      </div>
    </>
  );
}
