import BarList from '../../components/charts/BarList';
import { formatInteger } from '../../components/charts/chart.types';
import ColumnChart from '../../components/charts/ColumnChart';
import DonutChart from '../../components/charts/DonutChart';
import AnalyticsTable from '../../components/AnalyticsTable';
import ChartCard from '../../components/ChartCard';
import StatCard from '../../components/StatCard';
import { useCatalogNames } from '../../hooks/useCatalogNames';
import { useSuppliersIndicators } from '../../hooks/useSuppliersIndicators';
import type { SupplierVariety } from '../../types/analytics.types';
import { categoryLabel } from '../../utils/analyticsLabels';
import { formatPercent, toChartData } from '../../utils/chartData';
import styles from '../../Analytics.module.css';

const VISIBLE_CATEGORIES = 3;

export default function SuppliersTab() {
  const data = useSuppliersIndicators();
  const { locationName } = useCatalogNames();
  const retention = data.retention.data;

  return (
    <>
      <div className={styles.statsGrid}>
        <StatCard icon="🏭" label="Total proveedores" status={data.retention.status}
          value={formatInteger(retention?.total ?? 0)} hint="Registrados en el sistema" />
        <StatCard icon="✅" label="Proveedores activos" status={data.retention.status}
          value={formatInteger(retention?.active ?? 0)} hint={`${formatPercent(retention?.retentionRate ?? 0)} de retención`} />
        <StatCard icon="⏸️" label="Proveedores inactivos" status={data.retention.status}
          value={formatInteger(retention?.inactive ?? 0)} hint={`${formatPercent(retention?.churnRate ?? 0)} del total`} />
        <StatCard icon="🆕" label={`Nuevos (${data.recentDays} días)`} status={data.recent.status}
          value={formatInteger(data.recent.data?.totalRegistered ?? 0)}
          hint={`${formatInteger(data.recent.data?.active ?? 0)} activos`} />
      </div>

      <div className={styles.cardsGrid}>
        <ChartCard title="Tipo de documento" subtitle="Distribución de proveedores" resource={data.documentTypes}
          isEmpty={!data.documentTypes.data?.items.length}
          exportRows={data.documentTypes.data?.items.map((item) => ({ document: item.key, suppliers: item.total }))}
          exportFileName="proveedores-por-documento">
          {data.documentTypes.data && (
            <DonutChart title="Proveedores por tipo de documento" data={toChartData(data.documentTypes.data.items, (key) => key)}
              centerValue={formatInteger(data.documentTypes.data.total)} centerLabel="proveedores" />
          )}
        </ChartCard>

        <ChartCard title="Proveedores por categoría" subtitle="Categorías del catálogo que abastecen" resource={data.categories}
          isEmpty={!data.categories.data?.items.length}
          exportRows={data.categories.data?.items.map((item) => ({ category: categoryLabel(item.key), suppliers: item.total }))}
          exportFileName="proveedores-por-categoria">
          {data.categories.data && <BarList title="Proveedores por categoría" data={toChartData(data.categories.data.items, categoryLabel)} />}
        </ChartCard>

        <ChartCard wide title="Concentración geográfica" subtitle="Proveedores activos por ubigeo" resource={data.locations}
          isEmpty={!data.locations.data?.items.length}
          exportRows={data.locations.data?.items.map((item) => ({ ubigeo: item.key, zone: locationName(item.key), suppliers: item.total }))}
          exportFileName="proveedores-por-ubigeo">
          {data.locations.data && <ColumnChart title="Proveedores por zona" data={toChartData(data.locations.data.items, locationName)} />}
        </ChartCard>

        <ChartCard wide title="Top proveedores por variedad de categorías" subtitle="Proveedores con mayor cobertura del catálogo"
          resource={data.topVariety} isEmpty={!data.topVariety.data?.length}
          exportRows={data.topVariety.data?.map((supplier) => ({
            supplier: supplier.companyName, document: supplier.documentNumber,
            categories: supplier.categoryCount, status: supplier.active ? 'Activo' : 'Inactivo',
          }))}
          exportFileName="top-proveedores-variedad">
          {data.topVariety.data && (
            <AnalyticsTable<SupplierVariety>
              caption="Top proveedores por variedad de categorías"
              rows={data.topVariety.data}
              getRowKey={(supplier) => supplier.id}
              columns={[
                { key: 'rank', header: '#', render: (supplier) => String((data.topVariety.data?.indexOf(supplier) ?? 0) + 1).padStart(2, '0') },
                { key: 'name', header: 'Proveedor', render: (supplier) => supplier.companyName },
                { key: 'document', header: 'Documento', render: (supplier) => `${supplier.documentType} ${supplier.documentNumber}` },
                { key: 'count', header: 'N.º categorías', align: 'right', render: (supplier) => supplier.categoryCount },
                {
                  key: 'categories', header: 'Categorías', render: (supplier) => (
                    <span className={styles.pillList}>
                      {supplier.categories.slice(0, VISIBLE_CATEGORIES).map((category) => (
                        <span key={category} className={`${styles.pill} ${styles.pillNeutral}`}>{categoryLabel(category)}</span>
                      ))}
                      {supplier.categories.length > VISIBLE_CATEGORIES && <span className={styles.cardSubtitle}>+{supplier.categories.length - VISIBLE_CATEGORIES}</span>}
                    </span>
                  ),
                },
                {
                  key: 'status', header: 'Estado', render: (supplier) => (
                    <span className={`${styles.pill} ${supplier.active ? styles.pillGreen : styles.pillYellow}`}>
                      {supplier.active ? 'Activo' : 'Inactivo'}
                    </span>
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
