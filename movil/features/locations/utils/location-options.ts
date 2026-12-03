import type { ChipOption } from '@/components/common/chip-group';
import type { GeographicLocation } from '@/types/location.types';

export function departmentOptions(locations: readonly GeographicLocation[]): ChipOption<string>[] {
  return [...new Set(locations.map((location) => location.department))]
    .sort((first, second) => first.localeCompare(second, 'es'))
    .map((department) => ({ value: department, label: department }));
}

export function districtOptions(locations: readonly GeographicLocation[], department: string): ChipOption<string>[] {
  return locations
    .filter((location) => location.department === department)
    .sort((first, second) => first.district.localeCompare(second.district, 'es'))
    .map((location) => ({ value: String(location.id), label: `${location.district} (${location.province})` }));
}

/** Department shown first: the one of the selected id, else the first of the catalog. */
export function departmentOf(locations: readonly GeographicLocation[], ubigeoId: string): string {
  return locations.find((location) => String(location.id) === ubigeoId)?.department ?? locations[0]?.department ?? '';
}
