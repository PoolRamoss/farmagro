import FilterPanel, { FilterChip, FilterDateRange, FilterGroup } from '../../../shared/components/FilterPanel';
import { TRANSACTION_STATUS, TRANSACTION_STATUS_CONFIG, TRANSACTION_STATUSES } from '../../../shared/constants/transactionStatus';
import { SALES_CHANNEL, SALES_CHANNELS } from '../constants/saleOptions';
import type { SaleFilters } from '../utils/saleFilters';

interface SaleFiltersPanelProps {
  filters: SaleFilters;
  activeCount: number;
  onChange: <K extends keyof SaleFilters>(key: K, value: SaleFilters[K]) => void;
  onClear: () => void;
}

export default function SaleFiltersPanel({ filters, activeCount, onChange, onClear }: SaleFiltersPanelProps) {
  return (
    <FilterPanel
      search={filters.search}
      onSearchChange={(value) => onChange('search', value)}
      searchLabel="Buscar ventas"
      searchPlaceholder="Buscar por comprobante, cliente ID, notas..."
      activeCount={activeCount}
      onClear={onClear}
    >
      <FilterGroup label="Atajos">
        <FilterChip label="🌐 Pedidos web por atender" active={filters.status === TRANSACTION_STATUS.pending && filters.channel === SALES_CHANNEL.web}
          onClick={() => { onChange('status', TRANSACTION_STATUS.pending); onChange('channel', SALES_CHANNEL.web); }} />
      </FilterGroup>
      <FilterGroup label="Estado">
        <FilterChip label="Todas" active={filters.status === 'ALL'} onClick={() => onChange('status', 'ALL')} />
        {TRANSACTION_STATUSES.map((status) => (
          <FilterChip key={status} label={TRANSACTION_STATUS_CONFIG[status].label} active={filters.status === status}
            onClick={() => onChange('status', status)} color={TRANSACTION_STATUS_CONFIG[status].color} />
        ))}
      </FilterGroup>
      <FilterGroup label="Canal de venta">
        <FilterChip label="Todos" active={filters.channel === ''} onClick={() => onChange('channel', '')} />
        {SALES_CHANNELS.map((channel) => (
          <FilterChip key={channel.value} label={`${channel.icon} ${channel.label}`}
            active={filters.channel === channel.value} onClick={() => onChange('channel', channel.value)} />
        ))}
      </FilterGroup>
      <FilterDateRange label="Rango de fechas" from={filters.dateFrom} to={filters.dateTo}
        onFromChange={(value) => onChange('dateFrom', value)} onToChange={(value) => onChange('dateTo', value)} />
    </FilterPanel>
  );
}
