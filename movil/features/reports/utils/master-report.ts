import type { StatusFilter } from '@/types/person.types';
import { nowAsBusinessDateTime } from '@/utils/date';

/** Catalog masters whose backend builds `/export/{excel|pdf}?status=` files. */
export type MasterReportResource = 'persons' | 'products' | 'suppliers';
export type MasterReportFormat = 'pdf' | 'excel';

export const MASTER_REPORT_MIME_TYPES: Record<MasterReportFormat, string> = {
  pdf: 'application/pdf',
  excel: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
};

const FILE_EXTENSIONS: Record<MasterReportFormat, string> = { pdf: 'pdf', excel: 'xlsx' };

const RESOURCE_FILE_NAMES: Record<MasterReportResource, string> = {
  persons: 'personas',
  products: 'productos',
  suppliers: 'proveedores',
};

const STATUS_FILE_NAMES: Record<StatusFilter, string> = { active: 'activos', inactive: 'inactivos', all: 'todos' };

export const MASTER_REPORT_FORMAT_LABELS: Record<MasterReportFormat, string> = { pdf: 'PDF', excel: 'Excel' };

/** Backend path of the report; the status travels as query parameter (`active`, `inactive` or `all`). */
export function masterReportPath(resource: MasterReportResource, format: MasterReportFormat, status: StatusFilter): string {
  return `/${resource}/export/${format}?status=${status}`;
}

/** `reporte_productos_activos_yyyy-MM-dd.pdf`, dated in Lima. */
export function masterReportFileName(
  resource: MasterReportResource,
  format: MasterReportFormat,
  status: StatusFilter,
  now: Date = new Date(),
): string {
  const day = nowAsBusinessDateTime(now).slice(0, 10);
  return `reporte_${RESOURCE_FILE_NAMES[resource]}_${STATUS_FILE_NAMES[status]}_${day}.${FILE_EXTENSIONS[format]}`;
}
