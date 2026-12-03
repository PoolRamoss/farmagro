import { useRecordMutations, type RecordMutations } from '@/hooks/use-record-mutations';
import { getFullName } from '@/services/mappers/person.mapper';
import { PersonService } from '@/services/person.service';
import type { Person, PersonRequest } from '@/types/person.types';

const describePerson = (person: Person): string => `a ${getFullName(person)}`;

/** Create, update, deactivate and restore persons; `onChanged` reloads the screen data. */
export function usePersonMutations(onChanged: () => void): RecordMutations<Person, PersonRequest> {
  return useRecordMutations<Person, PersonRequest>(PersonService, describePerson, onChanged);
}
