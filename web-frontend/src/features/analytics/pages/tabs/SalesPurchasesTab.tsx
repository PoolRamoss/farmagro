import { formatCurrency } from '../../../../shared/utils/format';
import BarList from '../../components/charts/BarList';
import { formatInteger } from '../../components/charts/chart.types';
import ColumnChart from '../../components/charts/ColumnChart';
import AnalyticsTable from '../../components/AnalyticsTable';
import ChartCard from '../../components/ChartCard';
import StatCard from '../../components/StatCard';
import { useAnalyticsRange } from '../../hooks/useAnalyticsRange';
import { useCatalogNames } from '../../hooks/useCatalogNames';
import { useSalesPurchasesIndicators } from '../../hooks/useSalesPurchasesIndicators';
import type { ProductSales, SupplierPurchases } from '../../types/analytics.types';
import { colorAt, transactionStatusColor, transactionStatusLabel } from '../../utils/analyticsLabels';
import { toChartData } from '../../utils/chartData';
import { percentChange } from '../../utils/periods';
import styles from '../../Analytics.module.css';

function toProductChart(products: ProductSales[], productName: (id: string) => string) {
  return products.map((product, index) => ({
    key: product.productId, label: productName(product.productId), value: product.totalUnits, color: colorAt(index),
  }));
}

export default function SalesPurchasesTab() {
  const { range } = useAnalyticsRange();
  const data = useSalesPurchasesIndicators(range);
  const { productName, supplierName } = useCatalogNames();
  const sales = data.sales.data;
  const purchases = data.purchases.data;

  return (
    <>
      <div className={styles.statsGrid}>
        <StatCard icon="💰" label="Ventas registradas" status={data.sales.status}
          value={formatCurrency(sales?.current.totalAmount ?? 0)}
          delta={sales ? percentChange(sales.current.totalAmount, sales.previous.totalAmount) : null}
          hint="Sin ventas en el periodo anterior" />
        <StatCard icon="🛍️" label="Total compras" status={data.purchases.status}
          value={formatCurrency(purchases?.current.totalAmount ?? 0)}
          delta={purchases ? percentChange(purchases.current.totalAmount, purchases.previous.totalAmount) : null}
          hint="Sin compras en el periodo anterior" />
        <StatCard icon="💳" label="Ingresos cobrados" status={data.sales.status}
          value={formatCurrency(sales?.current.paidAmount ?? 0)}
          delta={sales ? percentChange(sales.current.paidAmount, sales.previous.paidAmount) : null}
          hint={`${formatInteger(sales?.current.paid ?? 0)} pagadas · ${formatInteger(sales?.current.pending ?? 0)} pendientes de cobro`} />
        <StatCard icon="📋" label="Compras pendientes" status={data.purchases.status} invertDelta
          value={formatInteger(purchases?.current.pending ?? 0)}
          delta={purchases ? percentChange(purchases.current.pending, purchases.previous.pending) : null}
          hint={`${formatInteger(purchases?.current.count ?? 0)} órdenes en el periodo`} />
      </div>

      <div className={styles.cardsGrid}>
        <ChartCard title="Ventas por estado" subtitle="Histórico de operaciones" resource={data.salesByStatus}
          isEmpty={!data.salesByStatus.data?.items.length}
          exportRows={data.salesByStatus.data?.items.map((item) => ({ status: transactionStatusLabel(item.key), sales: item.total }))}
          exportFileName="ventas-por-estado">
          {data.salesByStatus.data && (
            <ColumnChart title="Ventas por estado" data={toChartData(data.salesByStatus.data.items, transactionStatusLabel, transactionStatusColor)} />
          )}
        </ChartCard>

        <ChartCard title="Compras por estado" subtitle="Órdenes de compra a proveedores" resource={data.purchasesByStatus}
          isEmpty={!data.purchasesByStatus.data?.items.length}
          exportRows={data.purchasesByStatus.data?.items.map((item) => ({ status: transactionStatusLabel(item.key), purchases: item.total }))}
          exportFileName="compras-por-estado">
          {data.purchasesByStatus.data && (
            <ColumnChart title="Compras por estado" data={toChartData(data.purchasesByStatus.data.items, transactionStatusLabel, transactionStatusColor)} />
          )}
        </ChartCard>

        <ChartCard wide title="Top productos más vendidos" subtitle="Los 10 productos con más unidades vendidas"
          resource={data.topSoldProducts} isEmpty={!data.topSoldProducts.data?.length}
          exportRows={data.topSoldProducts.data?.map((product) => ({
            product: productName(product.productId), code: product.productId, units: product.totalUnits, revenue: product.totalAmount,
          }))}
          exportFileName="top-productos-vendidos">
          {data.topSoldProducts.data && (
            <BarList title="Unidades vendidas por producto" data={toProductChart(data.topSoldProducts.data, productName)}
              formatHint={(datum) => formatCurrency(data.topSoldProducts.data?.find((p) => p.productId === datum.key)?.totalAmount ?? 0)} />
          )}
        </ChartCard>

        <ChartCard title="Top proveedores por volumen de compra" subtitle="Acumulado histórico" resource={data.topSuppliers}
          isEmpty={!data.topSuppliers.data?.length}
          exportRows={data.topSuppliers.data?.map((supplier) => ({
            supplier: supplierName(supplier.supplierId), orders: supplier.totalOrders, amount: supplier.totalAmount,
          }))}
          exportFileName="top-proveedores-compras">
          {data.topSuppliers.data && (
            <AnalyticsTable<SupplierPurchases>
              caption="Top proveedores por volumen de compra"
              rows={data.topSuppliers.data}
              getRowKey={(supplier) => supplier.supplierId}
              columns={[
                { key: 'supplier', header: 'Proveedor', render: (supplier) => supplierName(supplier.supplierId) },
                { key: 'orders', header: 'Órdenes', align: 'right', render: (supplier) => formatInteger(supplier.totalOrders) },
                { key: 'amount', header: 'Monto total', align: 'right', render: (supplier) => formatCurrency(supplier.totalAmount) },
              ]}
            />
          )}
        </ChartCard>

        <ChartCard title="Top productos comprados" subtitle="Unidades adquiridas a proveedores" resource={data.topPurchasedProducts}
          isEmpty={!data.topPurchasedProducts.data?.length}
          exportRows={data.topPurchasedProducts.data?.map((product) => ({
            product: productName(product.productId), units: product.totalUnits, spent: product.totalAmount,
          }))}
          exportFileName="top-productos-comprados">
          {data.topPurchasedProducts.data && (
            <BarList title="Unidades compradas por producto" data={toProductChart(data.topPurchasedProducts.data, productName)} />
          )}
        </ChartCard>
      </div>
    </>
  );
}
