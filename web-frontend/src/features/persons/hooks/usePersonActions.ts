import { useMutationFeedback } from '../../../shared/hooks/useMutationFeedback';
import type { NoticeTone } from '../../../shared/hooks/useNotice';
import { confirmChange } from '../../../shared/utils/confirmation';
import { personService } from '../services/personService';
import type { Person, PersonRequest } from '../types/person.types';

interface PersonActionsOptions {
  notify: (message: string, tone?: NoticeTone) => void;
  onChanged: () => void;
  confirm?: (message: string) => boolean;
}

/** Person write operations, each one reporting its outcome on the page. */
export function usePersonActions({ notify, onChanged, confirm = (message) => window.confirm(message) }: PersonActionsOptions) {
  const runMutation = useMutationFeedback(notify, onChanged);

  const save = (person: Person | null, request: PersonRequest) =>
    runMutation(
      () => (person ? personService.update(person.id, request) : personService.create(request)).then(() => undefined),
      { success: person ? 'Persona actualizada correctamente.' : 'Persona creada correctamente.', failure: 'No se pudo guardar la persona.' },
      { rethrow: true },
    );

  const toggleStatus = async (person: Person) => {
    const action = person.status ? 'Desactivar' : 'Restaurar';
    const fullName = `${person.firstNames} ${person.lastNames}`;
    if (!confirmChange(confirm, notify, `¿${action} a ${fullName}?`, `la persona ${fullName}`)) return;
    await runMutation(
      () => (person.status ? personService.deactivate(person.id) : personService.restore(person.id)),
      {
        success: person.status ? 'Persona desactivada.' : 'Persona restaurada.',
        failure: `No se pudo ${action.toLowerCase()} a la persona.`,
      },
    );
  };


  return { save, toggleStatus };
}
