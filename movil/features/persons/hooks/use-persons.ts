import { useCallback } from 'react';
import { useFetch, type FetchState } from '@/hooks/use-fetch';
import { PersonService } from '@/services/person.service';
import type { Person, Role, StatusFilter } from '@/types/person.types';

const NO_PERSONS: Person[] = [];

export function usePersons(status: StatusFilter, role?: Role): FetchState<Person[]> {
  const fetcher = useCallback((signal: AbortSignal) => PersonService.list({ status, role }, signal), [status, role]);
  return useFetch(fetcher, NO_PERSONS);
}
