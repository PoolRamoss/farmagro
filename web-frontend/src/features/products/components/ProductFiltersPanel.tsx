import FilterPanel, { FilterChip, FilterGroup } from '../../../shared/components/FilterPanel';
import { PRODUCT_CATEGORIES } from '../../../shared/constants/productCategories';
import { RECORD_STATUS_FILTER_LABELS, type RecordStatusFilter } from '../../../shared/constants/transactionStatus';
import type { ProductFilters } from '../utils/productFilters';

interface ProductFiltersPanelProps {
  filters: ProductFilters;
  activeCount: number;
  onChange: <K extends keyof ProductFilters>(key: K, value: ProductFilters[K]) => void;
  onClear: () => void;
}

export default function ProductFiltersPanel({ filters, activeCount, onChange, onClear }: ProductFiltersPanelProps) {
  return (
    <FilterPanel
      search={filters.search}
      onSearchChange={(value) => onChange('search', value)}
      searchLabel="Buscar productos"
      searchPlaceholder="Buscar por nombre, marca, SKU..."
      activeCount={activeCount}
      onClear={onClear}
    >
      <FilterGroup label="Estado">
        {(Object.keys(RECORD_STATUS_FILTER_LABELS) as RecordStatusFilter[]).map((status) => (
          <FilterChip key={status} label={RECORD_STATUS_FILTER_LABELS[status]}
            active={filters.status === status} onClick={() => onChange('status', status)} />
        ))}
      </FilterGroup>
      <FilterGroup label="Categoría">
        <FilterChip label="Todas" active={filters.category === ''} onClick={() => onChange('category', '')} />
        {PRODUCT_CATEGORIES.map((category) => (
          <FilterChip key={category.value} label={category.label} active={filters.category === category.value}
            onClick={() => onChange('category', category.value)} />
        ))}
      </FilterGroup>
    </FilterPanel>
  );
}
