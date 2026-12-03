import { isWithinDateRange } from '../../../shared/utils/date';
import { sumBy } from '../../../shared/utils/money';
import type { InventoryMovement, MovementType } from '../types/inventory.types';

export interface InventoryFilters {
  search: string;
  type: 'ALL' | MovementType;
  dateFrom: string;
  dateTo: string;
}

export const DEFAULT_INVENTORY_FILTERS: InventoryFilters = { search: '', type: 'ALL', dateFrom: '', dateTo: '' };

export interface InventoryKpis {
  unitsIn: number;
  unitsOut: number;
  movements: number;
  inboundValue: number;
}

export function filterMovements(movements: readonly InventoryMovement[], filters: InventoryFilters): InventoryMovement[] {
  const query = filters.search.trim().toLowerCase();
  return movements.filter((movement) =>
    (filters.type === 'ALL' || movement.type === filters.type)
    && isWithinDateRange(movement.occurredAt, filters.dateFrom, filters.dateTo)
    && (!query || [movement.productName, movement.productId, movement.reference, movement.userId]
      .some((value) => value.toLowerCase().includes(query))));
}

export function calculateInventoryKpis(movements: readonly InventoryMovement[]): InventoryKpis {
  const inbound = movements.filter((movement) => movement.type === 'INBOUND');
  const outbound = movements.filter((movement) => movement.type === 'OUTBOUND');
  return {
    unitsIn: inbound.reduce((total, movement) => total + movement.quantity, 0),
    unitsOut: outbound.reduce((total, movement) => total + movement.quantity, 0),
    movements: movements.length,
    inboundValue: sumBy(inbound, (movement) => movement.quantity * movement.unitCost),
  };
}

export function countActiveInventoryFilters(filters: InventoryFilters): number {
  return (filters.type !== 'ALL' ? 1 : 0) + (filters.dateFrom || filters.dateTo ? 1 : 0);
}

export function getInventoryFilterKey(filters: InventoryFilters): string {
  return [filters.search.trim().toLowerCase(), filters.type, filters.dateFrom, filters.dateTo].join('|');
}
