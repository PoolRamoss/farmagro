import { useCallback, useMemo, useState } from 'react';
import { useAsyncResource } from '../../../shared/hooks/useAsyncResource';
import { usePagination } from '../../../shared/hooks/usePagination';
import { personService } from '../services/personService';
import type { Person } from '../types/person.types';
import {
  countActivePersonFilters,
  DEFAULT_PERSON_FILTERS,
  filterPersons,
  getPersonFilterKey,
  type PersonFilters,
} from '../utils/personFilters';

const EMPTY_PERSONS: Person[] = [];

/** Loads persons for the selected status and derives filtered rows and pagination. */
export function usePersonsList() {
  const [filters, setFilters] = useState<PersonFilters>(DEFAULT_PERSON_FILTERS);
  const { status } = filters;

  const loadPersons = useCallback(
    (signal: AbortSignal) => (status === 'all' ? personService.getAll(signal) : personService.getByStatus(status === 'active', signal)),
    [status],
  );
  const persons = useAsyncResource(loadPersons, EMPTY_PERSONS);
  const filteredPersons = useMemo(() => filterPersons(persons.data, filters), [persons.data, filters]);
  const pagination = usePagination(filteredPersons, getPersonFilterKey(filters));

  const updateFilter = useCallback(<K extends keyof PersonFilters>(key: K, value: PersonFilters[K]) => {
    setFilters((previous) => ({ ...previous, [key]: value }));
  }, []);
  const clearFilters = useCallback(() => setFilters(DEFAULT_PERSON_FILTERS), []);

  return {
    persons,
    filters,
    updateFilter,
    clearFilters,
    activeFilterCount: countActivePersonFilters(filters),
    filteredPersons,
    pagination,
  };
}
