import { useCallback } from 'react';
import { router } from 'expo-router';
import { LOGIN_ROUTE, ROLE_HOME_ROUTES } from '@/constants/routes';
import { useAuthStore } from '@/store/auth.store';

/**
 * Goes back when there is history; otherwise (deep link, reload) returns to the user's home tab
 * instead of leaving them on a screen without a way out.
 */
export function useBackNavigation(): () => void {
  const role = useAuthStore((state) => state.role);
  return useCallback(() => {
    if (router.canGoBack()) router.back();
    else router.replace(role ? ROLE_HOME_ROUTES[role] : LOGIN_ROUTE);
  }, [role]);
}
