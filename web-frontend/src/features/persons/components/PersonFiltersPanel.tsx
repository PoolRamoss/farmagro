import FilterPanel, { FilterChip, FilterGroup } from '../../../shared/components/FilterPanel';
import { ROLE_COLORS, ROLE_LABELS, USER_ROLES } from '../../../shared/constants/roles';
import { RECORD_STATUS_FILTER_LABELS, type RecordStatusFilter } from '../../../shared/constants/transactionStatus';
import type { PersonFilters } from '../utils/personFilters';

interface PersonFiltersPanelProps {
  filters: PersonFilters;
  activeCount: number;
  onChange: <K extends keyof PersonFilters>(key: K, value: PersonFilters[K]) => void;
  onClear: () => void;
}

export default function PersonFiltersPanel({ filters, activeCount, onChange, onClear }: PersonFiltersPanelProps) {
  return (
    <FilterPanel
      search={filters.search}
      onSearchChange={(value) => onChange('search', value)}
      searchLabel="Buscar personas"
      searchPlaceholder="Buscar por nombre, documento, email..."
      activeCount={activeCount}
      onClear={onClear}
    >
      <FilterGroup label="Estado">
        {(Object.keys(RECORD_STATUS_FILTER_LABELS) as RecordStatusFilter[]).map((status) => (
          <FilterChip key={status} label={RECORD_STATUS_FILTER_LABELS[status]}
            active={filters.status === status} onClick={() => onChange('status', status)} />
        ))}
      </FilterGroup>
      <FilterGroup label="Rol">
        <FilterChip label="Todos" active={filters.role === 'ALL'} onClick={() => onChange('role', 'ALL')} />
        {USER_ROLES.map((role) => (
          <FilterChip key={role} label={ROLE_LABELS[role]} active={filters.role === role}
            onClick={() => onChange('role', role)} color={ROLE_COLORS[role]} />
        ))}
      </FilterGroup>
    </FilterPanel>
  );
}
