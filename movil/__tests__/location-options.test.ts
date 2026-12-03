import { departmentOf, departmentOptions, districtOptions } from '@/features/locations/utils/location-options';
import type { GeographicLocation } from '@/types/location.types';

const CATALOG: GeographicLocation[] = [
  { id: 1, department: 'Lima', province: 'Lima', district: 'Ate' },
  { id: 2, department: 'La Libertad', province: 'Trujillo', district: 'El Porvenir' },
  { id: 11, department: 'Lima', province: 'Cañete', district: 'Asia' },
];

describe('location options', () => {
  it('lists departments once and the districts of one department with their backend ids', () => {
    expect(departmentOptions(CATALOG).map((option) => option.value)).toEqual(['La Libertad', 'Lima']);
    expect(districtOptions(CATALOG, 'Lima')).toEqual([
      { value: '11', label: 'Asia (Cañete)' },
      { value: '1', label: 'Ate (Lima)' },
    ]);
  });

  it('opens on the department of the selected id, or the first one when nothing is selected', () => {
    expect(departmentOf(CATALOG, '2')).toBe('La Libertad');
    expect(departmentOf(CATALOG, '')).toBe('Lima');
    expect(departmentOf([], '')).toBe('');
  });
});
