import FilterPanel, { FilterChip, FilterDateRange, FilterGroup, FilterSelect } from '../../../shared/components/FilterPanel';
import { TRANSACTION_STATUS_CONFIG, TRANSACTION_STATUSES } from '../../../shared/constants/transactionStatus';
import type { PurchaseFilters } from '../utils/purchaseFilters';

interface PurchaseFiltersPanelProps {
  filters: PurchaseFilters;
  activeCount: number;
  supplierOptions: ReadonlyArray<{ value: string; label: string }>;
  onChange: <K extends keyof PurchaseFilters>(key: K, value: PurchaseFilters[K]) => void;
  onClear: () => void;
}

export default function PurchaseFiltersPanel({ filters, activeCount, supplierOptions, onChange, onClear }: PurchaseFiltersPanelProps) {
  return (
    <FilterPanel
      search={filters.search}
      onSearchChange={(value) => onChange('search', value)}
      searchLabel="Buscar compras"
      searchPlaceholder="Buscar por comprobante, proveedor, notas..."
      activeCount={activeCount}
      onClear={onClear}
    >
      <FilterGroup label="Estado">
        <FilterChip label="Todas" active={filters.status === 'ALL'} onClick={() => onChange('status', 'ALL')} />
        {TRANSACTION_STATUSES.map((status) => (
          <FilterChip key={status} label={TRANSACTION_STATUS_CONFIG[status].label} active={filters.status === status}
            onClick={() => onChange('status', status)} color={TRANSACTION_STATUS_CONFIG[status].color} />
        ))}
      </FilterGroup>
      <FilterSelect label="Proveedor" value={filters.supplierId} onChange={(value) => onChange('supplierId', value)}
        options={supplierOptions} placeholder="Todos los proveedores" />
      <FilterDateRange label="Rango de fechas" from={filters.dateFrom} to={filters.dateTo}
        onFromChange={(value) => onChange('dateFrom', value)} onToChange={(value) => onChange('dateTo', value)} />
    </FilterPanel>
  );
}
