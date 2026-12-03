import { PAYMENT_METHOD_LABELS, SALES_CHANNEL_LABELS, TRANSACTION_STATUS_LABELS } from '@/constants/labels';
import type { GeneralKpis } from '../report.types';
import type { Sale } from '@/types/sale.types';
import { nowAsBusinessDateTime } from '@/utils/date';

/** Lets Excel detect UTF-8 so accents survive. */
export const CSV_BOM = '﻿';
const CSV_EOL = '\r\n';
const NEEDS_QUOTES = /[",\r\n]/;

export const CSV_MIME_TYPE = 'text/csv';
export const SALES_CSV_HEADERS = ['Factura', 'Fecha', 'Total', 'Estado', 'Método de pago', 'Canal'] as const;

/** Quotes a cell when it holds a comma, quote or line break, doubling inner quotes (RFC 4180). */
export function escapeCsvCell(value: string): string {
  return NEEDS_QUOTES.test(value) ? `"${value.replace(/"/g, '""')}"` : value;
}

export function buildCsv(headers: readonly string[], rows: readonly (readonly string[])[]): string {
  const lines = [headers, ...rows].map((row) => row.map(escapeCsvCell).join(','));
  return `${CSV_BOM}${lines.join(CSV_EOL)}${CSV_EOL}`;
}

export function buildSalesCsv(sales: readonly Sale[]): string {
  const rows = sales.map((sale) => [
    sale.invoiceNumber,
    sale.saleDate ? sale.saleDate.replace('T', ' ').slice(0, 16) : '',
    sale.total.toFixed(2),
    TRANSACTION_STATUS_LABELS[sale.status],
    sale.paymentMethod ? PAYMENT_METHOD_LABELS[sale.paymentMethod] : '',
    sale.salesChannel ? SALES_CHANNEL_LABELS[sale.salesChannel] : '',
  ]);
  return buildCsv(SALES_CSV_HEADERS, rows);
}

/** `reporte_ventas_yyyy-MM-dd.csv`, dated in Lima. */
export function salesCsvFileName(now: Date = new Date()): string {
  return `reporte_ventas_${nowAsBusinessDateTime(now).slice(0, 10)}.csv`;
}

export const KPI_CSV_HEADERS = ['Indicador', 'Valor'] as const;

/** KPI summary; a KPI whose source failed to load leaves its value cell empty instead of 0. */
export function buildKpisCsv(kpis: GeneralKpis): string {
  const count = (value: number | null) => (value === null ? '' : String(value));
  return buildCsv(KPI_CSV_HEADERS, [
    ['Total de ventas', count(kpis.totalSales)],
    ['Ingresos (pagadas)', kpis.revenue === null ? '' : kpis.revenue.toFixed(2)],
    ['Ventas pendientes', count(kpis.pendingSales)],
    ['Ventas anuladas', count(kpis.cancelledSales)],
    ['Entregas activas', count(kpis.activeDeliveries)],
    ['Personas activas', count(kpis.activePersons)],
    ['Productos activos', count(kpis.activeProducts)],
  ]);
}

export function kpisCsvFileName(now: Date = new Date()): string {
  return `reporte_kpis_${nowAsBusinessDateTime(now).slice(0, 10)}.csv`;
}
