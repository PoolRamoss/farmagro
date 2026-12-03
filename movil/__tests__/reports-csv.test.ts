import { buildCsv, buildKpisCsv, buildSalesCsv, CSV_BOM, escapeCsvCell, salesCsvFileName } from '@/features/reports/utils/csv';
import { formatIssuedAt } from '@/features/reports/utils/issued-at';
import type { GeneralKpis } from '@/features/reports/report.types';
import type { Sale } from '@/types/sale.types';

const SALE: Sale = {
  id: 1,
  invoiceNumber: 'F001-1',
  saleDate: '2026-11-13T09:30:45',
  paymentMethod: 'Yape',
  salesChannel: 'WhatsApp',
  status: 'PAID',
  subtotal: 0,
  discount: 0,
  igv: 0,
  total: 118,
  customerId: 'PER001',
  sellerId: 'PER002',
  details: [],
};

describe('csv export', () => {
  it('escapes commas, quotes and line breaks', () => {
    expect(escapeCsvCell('plain')).toBe('plain');
    expect(escapeCsvCell('a,b')).toBe('"a,b"');
    expect(escapeCsvCell('say "hi"')).toBe('"say ""hi"""');
    expect(escapeCsvCell('line1\nline2')).toBe('"line1\nline2"');
  });

  it('starts with a UTF-8 BOM and ends rows with CRLF', () => {
    const csv = buildCsv(['A', 'B'], [['1', 'x,y']]);
    expect(csv.startsWith(CSV_BOM)).toBe(true);
    expect(csv).toBe(`${CSV_BOM}A,B\r\n1,"x,y"\r\n`);
  });

  it('builds the sales CSV with Spanish labels', () => {
    const lines = buildSalesCsv([SALE, { ...SALE, id: 2, invoiceNumber: 'F001-2', paymentMethod: undefined, salesChannel: undefined, saleDate: undefined, status: 'CANCELLED' }])
      .slice(1)
      .split('\r\n');
    expect(lines[0]).toBe('Factura,Fecha,Total,Estado,Método de pago,Canal');
    expect(lines[1]).toBe('F001-1,2026-11-13 09:30,118.00,Pagado,Yape,WhatsApp');
    expect(lines[2]).toBe('F001-2,,118.00,Anulado,,');
  });

  it('builds a header-only CSV when there are no sales', () => {
    expect(buildSalesCsv([]).slice(1)).toBe('Factura,Fecha,Total,Estado,Método de pago,Canal\r\n');
  });

  it('names the file with the Lima date and formats the issue date', () => {
    const now = new Date('2026-11-14T02:00:00Z'); // still 13 Nov 21:00 in Lima
    expect(salesCsvFileName(now)).toBe('reporte_ventas_2026-11-13.csv');
    expect(formatIssuedAt(now)).toBe('13/11/2026 21:00 (hora de Lima)');
  });

  it('leaves KPI cells empty when their source failed, and writes 0 for loaded empty sources', () => {
    const kpis: GeneralKpis = {
      totalSales: null,
      revenue: null,
      pendingSales: null,
      cancelledSales: null,
      activeDeliveries: 0,
      activePersons: 3,
      activeProducts: null,
    };
    const lines = buildKpisCsv(kpis).slice(1).split('\r\n');
    expect(lines[0]).toBe('Indicador,Valor');
    expect(lines[1]).toBe('Total de ventas,');
    expect(lines[2]).toBe('Ingresos (pagadas),');
    expect(lines[5]).toBe('Entregas activas,0');
    expect(lines[6]).toBe('Personas activas,3');
    expect(lines[7]).toBe('Productos activos,');
  });

  it('formats revenue with two decimals when sales loaded', () => {
    const kpis: GeneralKpis = { totalSales: 0, revenue: 0, pendingSales: 0, cancelledSales: 0, activeDeliveries: 0, activePersons: 0, activeProducts: 0 };
    expect(buildKpisCsv(kpis)).toContain('Ingresos (pagadas),0.00');
  });
});
