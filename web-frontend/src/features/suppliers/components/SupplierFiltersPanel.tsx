import FilterPanel, { FilterChip, FilterGroup } from '../../../shared/components/FilterPanel';
import { PRODUCT_CATEGORIES } from '../../../shared/constants/productCategories';
import { RECORD_STATUS_FILTER_LABELS, type RecordStatusFilter } from '../../../shared/constants/transactionStatus';
import type { SupplierFilters } from '../utils/supplierFilters';

interface SupplierFiltersPanelProps {
  filters: SupplierFilters;
  activeCount: number;
  onChange: <K extends keyof SupplierFilters>(key: K, value: SupplierFilters[K]) => void;
  onClear: () => void;
}

export default function SupplierFiltersPanel({ filters, activeCount, onChange, onClear }: SupplierFiltersPanelProps) {
  return (
    <FilterPanel
      search={filters.search}
      onSearchChange={(value) => onChange('search', value)}
      searchLabel="Buscar proveedores"
      searchPlaceholder="Buscar por RUC, razón social, email..."
      activeCount={activeCount}
      onClear={onClear}
    >
      <FilterGroup label="Estado">
        {(Object.keys(RECORD_STATUS_FILTER_LABELS) as RecordStatusFilter[]).map((status) => (
          <FilterChip key={status} label={RECORD_STATUS_FILTER_LABELS[status]}
            active={filters.status === status} onClick={() => onChange('status', status)} />
        ))}
      </FilterGroup>
      <FilterGroup label="Categoría que provee">
        <FilterChip label="Todas" active={filters.category === ''} onClick={() => onChange('category', '')} />
        {PRODUCT_CATEGORIES.map((category) => (
          <FilterChip key={category.value} label={category.label} active={filters.category === category.value}
            onClick={() => onChange('category', category.value)} />
        ))}
      </FilterGroup>
    </FilterPanel>
  );
}
