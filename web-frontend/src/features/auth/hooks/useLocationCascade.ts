import { useMemo, useState } from 'react';
import { DEFAULT_DEPARTMENT, DEFAULT_PROVINCE } from '../../locations/constants/fallbackLocations';
import type { GeographicLocation } from '../../locations/types/location.types';

function uniqueSorted(values: string[]): string[] {
  return [...new Set(values)].sort((a, b) => a.localeCompare(b, 'es'));
}

function pickDefault(options: string[], preferred: string): string {
  return options.includes(preferred) ? preferred : options[0] ?? '';
}

/**
 * Department → province → district selection derived from the ubigeo catalog.
 * Until the user picks a value, sensible defaults (Lima / Cañete) are derived
 * during render instead of being copied into state by an effect.
 */
export function useLocationCascade(locations: GeographicLocation[]) {
  const [department, setDepartment] = useState<string | null>(null);
  const [province, setProvince] = useState<string | null>(null);

  const departments = useMemo(() => uniqueSorted(locations.map((location) => location.department)), [locations]);
  const selectedDepartment = department ?? pickDefault(departments, DEFAULT_DEPARTMENT);

  const provinces = useMemo(
    () => uniqueSorted(locations.filter((l) => l.department === selectedDepartment).map((l) => l.province)),
    [locations, selectedDepartment],
  );
  const selectedProvince = province && provinces.includes(province) ? province : pickDefault(provinces, DEFAULT_PROVINCE);

  const districts = useMemo(
    () => locations.filter((l) => l.department === selectedDepartment && l.province === selectedProvince),
    [locations, selectedDepartment, selectedProvince],
  );

  const changeDepartment = (value: string) => {
    setDepartment(value);
    setProvince(null);
  };

  return {
    departments,
    provinces,
    districts,
    selectedDepartment,
    selectedProvince,
    changeDepartment,
    changeProvince: setProvince,
  };
}
