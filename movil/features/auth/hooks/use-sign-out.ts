import { useCallback } from 'react';
import { router } from 'expo-router';
import { LOGIN_ROUTE } from '@/constants/routes';
import { disableExpiryReminder } from '@/features/notifications/utils/expiry-reminder';
import { useAuthStore } from '@/store/auth.store';
import { confirmAction } from '@/utils/confirm';

async function cancelReminders(): Promise<void> {
  try {
    await disableExpiryReminder();
  } catch (error) {
    console.warn('[sign-out] Scheduled reminder could not be cancelled', error);
  }
}

/** Asks for confirmation, cancels this user's reminders, clears the session and returns to login. */
export function useSignOut(): () => void {
  const signOut = useAuthStore((state) => state.signOut);

  return useCallback(() => {
    confirmAction({
      title: 'Cerrar sesión',
      message: '¿Deseas salir de tu cuenta?',
      confirmLabel: 'Salir',
      destructive: true,
      onConfirm: () => {
        void cancelReminders()
          .then(signOut)
          .then(() => router.replace(LOGIN_ROUTE));
      },
    });
  }, [signOut]);
}
