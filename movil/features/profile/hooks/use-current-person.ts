import type { FetchState } from '@/hooks/use-fetch';
import { usePerson } from '@/features/persons/hooks/use-person';
import { useAuthStore } from '@/store/auth.store';
import type { Person } from '@/types/person.types';

/** Person record of the signed-in user. */
export function useCurrentPerson(): FetchState<Person | null> {
  const userId = useAuthStore((state) => state.userId);
  return usePerson(userId);
}
