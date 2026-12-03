import { useCallback, useState } from 'react';
import { useAsyncAction } from '@/hooks/use-async-action';
import { useFetch } from '@/hooks/use-fetch';
import { disableExpiryReminder, enableExpiryReminder, getScheduledReminderId } from '../utils/expiry-reminder';

const PERMISSION_DENIED_MESSAGE =
  'Las notificaciones están desactivadas para FarmAgro. Actívalas en Ajustes del teléfono para recibir el recordatorio.';
const NOTIFICATIONS_UNSUPPORTED_MESSAGE = 'Los recordatorios de inventario están disponibles en la app instalada, no en el navegador.';

/** Daily inventory reminder switch for the warehouse role. */
export function useExpiryReminder() {
  const [override, setOverride] = useState<boolean | null>(null);
  const [permissionError, setPermissionError] = useState<string | null>(null);
  const { run, pending, error, clearError } = useAsyncAction();
  const fetcher = useCallback(async () => (await getScheduledReminderId()) !== null, []);
  const { data: scheduled } = useFetch(fetcher, false);
  const enabled = override ?? scheduled;

  const toggle = useCallback(async () => {
    setPermissionError(null);
    await run(async () => {
      if (enabled) {
        await disableExpiryReminder();
        setOverride(false);
        return;
      }
      const result = await enableExpiryReminder();
      if (result === 'denied') setPermissionError(PERMISSION_DENIED_MESSAGE);
      if (result === 'unsupported') setPermissionError(NOTIFICATIONS_UNSUPPORTED_MESSAGE);
      setOverride(result === 'enabled');
    });
  }, [enabled, run]);

  const dismissError = useCallback(() => {
    setPermissionError(null);
    clearError();
  }, [clearError]);

  return { enabled, toggle, pending, error: permissionError ?? error, dismissError };
}
