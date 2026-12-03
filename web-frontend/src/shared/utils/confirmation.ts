import type { NoticeTone } from '../hooks/useNotice';

type Notify = (message: string, tone?: NoticeTone) => void;

/**
 * Asks before a destructive change. When the user declines, the page says so
 * ("nothing changed") instead of returning in silence, so every important
 * operation ends with a visible result: done, failed or cancelled.
 */
export function confirmChange(
  confirm: (message: string) => boolean,
  notify: Notify,
  question: string,
  subject: string,
): boolean {
  if (confirm(question)) return true;
  notify(`Operación cancelada: ${subject} no se modificó.`, 'info');
  return false;
}
