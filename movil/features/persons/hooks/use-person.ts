import { useCallback } from 'react';
import { useFetch, type FetchState } from '@/hooks/use-fetch';
import { PersonService } from '@/services/person.service';
import type { Person } from '@/types/person.types';

/** Loads one person; an empty id resolves to null without calling the API. */
export function usePerson(personId: string): FetchState<Person | null> {
  const fetcher = useCallback(
    (signal: AbortSignal) => (personId ? PersonService.getById(personId, signal) : Promise.resolve(null)),
    [personId],
  );
  return useFetch<Person | null>(fetcher, null);
}
