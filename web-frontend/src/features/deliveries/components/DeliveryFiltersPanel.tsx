import FilterPanel, { FilterChip, FilterDateRange, FilterGroup } from '../../../shared/components/FilterPanel';
import { DELIVERY_STATUS_CONFIG, DELIVERY_TYPE_CONFIG } from '../constants/deliveryOptions';
import { DELIVERY_STATUSES, DELIVERY_TYPES } from '../types/delivery.types';
import type { DeliveryFilters } from '../utils/deliveryFilters';

interface DeliveryFiltersPanelProps {
  filters: DeliveryFilters;
  activeCount: number;
  onChange: <K extends keyof DeliveryFilters>(key: K, value: DeliveryFilters[K]) => void;
  onClear: () => void;
}

export default function DeliveryFiltersPanel({ filters, activeCount, onChange, onClear }: DeliveryFiltersPanelProps) {
  return (
    <FilterPanel
      search={filters.search}
      onSearchChange={(value) => onChange('search', value)}
      searchLabel="Buscar entregas"
      searchPlaceholder="Buscar por referencia, dirección, venta..."
      activeCount={activeCount}
      onClear={onClear}
    >
      <FilterGroup label="Estado">
        <FilterChip label="Todos" active={filters.status === 'ALL'} onClick={() => onChange('status', 'ALL')} />
        {DELIVERY_STATUSES.map((status) => (
          <FilterChip key={status} label={DELIVERY_STATUS_CONFIG[status].label} active={filters.status === status}
            onClick={() => onChange('status', status)} color={DELIVERY_STATUS_CONFIG[status].color} />
        ))}
      </FilterGroup>
      <FilterGroup label="Tipo de entrega">
        <FilterChip label="Todos" active={filters.type === ''} onClick={() => onChange('type', '')} />
        {DELIVERY_TYPES.map((type) => (
          <FilterChip key={type} label={`${DELIVERY_TYPE_CONFIG[type].icon} ${DELIVERY_TYPE_CONFIG[type].label}`}
            active={filters.type === type} onClick={() => onChange('type', type)} />
        ))}
      </FilterGroup>
      <FilterDateRange label="Rango de fechas programadas" from={filters.dateFrom} to={filters.dateTo}
        onFromChange={(value) => onChange('dateFrom', value)} onToChange={(value) => onChange('dateTo', value)} />
    </FilterPanel>
  );
}
