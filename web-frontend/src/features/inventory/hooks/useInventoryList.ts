import { useCallback, useMemo, useState } from 'react';
import { useAsyncResource } from '../../../shared/hooks/useAsyncResource';
import { usePagination } from '../../../shared/hooks/usePagination';
import { inventoryService } from '../services/inventoryService';
import type { InventoryMovement } from '../types/inventory.types';
import {
  calculateInventoryKpis,
  countActiveInventoryFilters,
  DEFAULT_INVENTORY_FILTERS,
  filterMovements,
  getInventoryFilterKey,
  type InventoryFilters,
} from '../utils/inventoryFilters';

const EMPTY_MOVEMENTS: InventoryMovement[] = [];

/** Loads stock movements and derives filtered rows, KPIs and pagination. */
export function useInventoryList() {
  const [filters, setFilters] = useState<InventoryFilters>(DEFAULT_INVENTORY_FILTERS);
  const loadMovements = useCallback((signal: AbortSignal) => inventoryService.getMovements(signal), []);
  const movements = useAsyncResource(loadMovements, EMPTY_MOVEMENTS);
  const filteredMovements = useMemo(() => filterMovements(movements.data, filters), [movements.data, filters]);
  const kpis = useMemo(() => calculateInventoryKpis(movements.data), [movements.data]);
  const pagination = usePagination(filteredMovements, getInventoryFilterKey(filters));

  const updateFilter = useCallback(<K extends keyof InventoryFilters>(key: K, value: InventoryFilters[K]) => {
    setFilters((previous) => ({ ...previous, [key]: value }));
  }, []);
  const clearFilters = useCallback(() => setFilters(DEFAULT_INVENTORY_FILTERS), []);

  return {
    movements,
    filters,
    updateFilter,
    clearFilters,
    activeFilterCount: countActiveInventoryFilters(filters),
    filteredMovements,
    kpis,
    pagination,
  };
}
