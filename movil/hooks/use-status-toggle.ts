import { useCallback } from 'react';
import { useAsyncAction } from './use-async-action';
import { confirmAction } from '@/utils/confirm';

interface ToggleableRecord {
  id: string;
  active: boolean;
}

interface StatusToggleOptions<T extends ToggleableRecord> {
  deactivate: (id: string) => Promise<void>;
  restore: (id: string) => Promise<void>;
  describe: (record: T) => string;
  /** Called after the server confirms the change, typically a refetch. */
  onChanged: () => void;
}

export interface StatusToggle<T> {
  requestToggle: (record: T) => void;
  pending: boolean;
  error: string | null;
  clearError: () => void;
}

/** Confirms, then soft-deletes or restores a record, guarding against double taps. */
export function useStatusToggle<T extends ToggleableRecord>({
  deactivate,
  restore,
  describe,
  onChanged,
}: StatusToggleOptions<T>): StatusToggle<T> {
  const { run, pending, error, clearError } = useAsyncAction();

  const requestToggle = useCallback(
    (record: T) => {
      const verb = record.active ? 'Desactivar' : 'Restaurar';
      confirmAction({
        title: verb,
        message: `¿${verb} ${describe(record)}?`,
        confirmLabel: verb,
        destructive: record.active,
        onConfirm: () => {
          void run(async () => {
            await (record.active ? deactivate(record.id) : restore(record.id));
            onChanged();
          });
        },
      });
    },
    [deactivate, describe, onChanged, restore, run],
  );

  return { requestToggle, pending, error, clearError };
}
