import { useCallback } from 'react';
import { useStatusToggle, type StatusToggle } from './use-status-toggle';
import { notifySuccess } from '@/utils/haptics';

interface ToggleableRecord {
  id: string;
  active: boolean;
}

/** CRUD surface shared by the person, product and supplier services. */
export interface RecordService<TRecord, TRequest> {
  create: (payload: TRequest) => Promise<TRecord>;
  update: (id: string, payload: TRequest) => Promise<TRecord>;
  deactivate: (id: string) => Promise<void>;
  restore: (id: string) => Promise<void>;
}

export interface RecordMutations<TRecord, TRequest> {
  /** Creates the record, or updates it when `existingId` is given, then reloads. */
  save: (payload: TRequest, existingId?: string) => Promise<void>;
  statusToggle: StatusToggle<TRecord>;
}

/**
 * Write operations for a catalog record. `service` and `describe` must be module-level values so the
 * callbacks stay stable; `onChanged` usually is the list's refetch.
 */
export function useRecordMutations<TRecord extends ToggleableRecord, TRequest>(
  service: RecordService<TRecord, TRequest>,
  describe: (record: TRecord) => string,
  onChanged: () => void,
): RecordMutations<TRecord, TRequest> {
  const save = useCallback(
    async (payload: TRequest, existingId?: string) => {
      if (existingId) await service.update(existingId, payload);
      else await service.create(payload);
      notifySuccess();
      onChanged();
    },
    [service, onChanged],
  );

  const statusToggle = useStatusToggle<TRecord>({
    deactivate: service.deactivate,
    restore: service.restore,
    describe,
    onChanged,
  });

  return { save, statusToggle };
}
