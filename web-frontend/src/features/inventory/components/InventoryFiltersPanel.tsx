import FilterPanel, { FilterChip, FilterDateRange, FilterGroup } from '../../../shared/components/FilterPanel';
import { MOVEMENT_CONFIG, MOVEMENT_TYPES } from '../constants/movementConfig';
import type { InventoryFilters } from '../utils/inventoryFilters';

interface InventoryFiltersPanelProps {
  filters: InventoryFilters;
  activeCount: number;
  onChange: <K extends keyof InventoryFilters>(key: K, value: InventoryFilters[K]) => void;
  onClear: () => void;
}

export default function InventoryFiltersPanel({ filters, activeCount, onChange, onClear }: InventoryFiltersPanelProps) {
  return (
    <FilterPanel
      search={filters.search}
      onSearchChange={(value) => onChange('search', value)}
      searchLabel="Buscar movimientos"
      searchPlaceholder="Buscar por producto, referencia, usuario..."
      activeCount={activeCount}
      onClear={onClear}
    >
      <FilterGroup label="Tipo de movimiento">
        <FilterChip label="Todos" active={filters.type === 'ALL'} onClick={() => onChange('type', 'ALL')} />
        {MOVEMENT_TYPES.map((type) => (
          <FilterChip key={type} label={MOVEMENT_CONFIG[type].label} active={filters.type === type}
            onClick={() => onChange('type', type)} color={MOVEMENT_CONFIG[type].color} />
        ))}
      </FilterGroup>
      <FilterDateRange label="Rango de fechas" from={filters.dateFrom} to={filters.dateTo}
        onFromChange={(value) => onChange('dateFrom', value)} onToChange={(value) => onChange('dateTo', value)} />
    </FilterPanel>
  );
}
