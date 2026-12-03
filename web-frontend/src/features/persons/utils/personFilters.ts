import type { UserRole } from '../../../shared/constants/roles';
import type { RecordStatusFilter } from '../../../shared/constants/transactionStatus';
import type { Person } from '../types/person.types';

export type PersonRoleFilter = 'ALL' | UserRole;

export interface PersonFilters {
  search: string;
  role: PersonRoleFilter;
  status: RecordStatusFilter;
}

export const DEFAULT_PERSON_FILTERS: PersonFilters = { search: '', role: 'ALL', status: 'active' };

/** Applies role and text filters locally (status is resolved by the loader). */
export function filterPersons(persons: readonly Person[], filters: PersonFilters): Person[] {
  const query = filters.search.trim().toLowerCase();
  return persons.filter((person) =>
    (filters.role === 'ALL' || person.role === filters.role)
    && (!query || [person.firstNames, person.lastNames, person.documentNumber, person.email]
      .some((value) => value.toLowerCase().includes(query))));
}

export function countActivePersonFilters(filters: PersonFilters): number {
  return (filters.role !== 'ALL' ? 1 : 0) + (filters.status !== DEFAULT_PERSON_FILTERS.status ? 1 : 0);
}

export function getPersonFilterKey(filters: PersonFilters): string {
  return [filters.search.trim().toLowerCase(), filters.role, filters.status].join('|');
}
