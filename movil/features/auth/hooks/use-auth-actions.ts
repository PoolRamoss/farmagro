import { useCallback } from 'react';
import { router } from 'expo-router';
import { ROLE_HOME_ROUTES } from '@/constants/routes';
import { useAsyncAction } from '@/hooks/use-async-action';
import { AuthService } from '@/services/auth.service';
import { useAuthStore } from '@/store/auth.store';
import type { LoginRequest, RegisterRequest } from '@/types/auth.types';

/** Signs in, stores the session and opens the role's home tab. */
export function useLogin() {
  const signIn = useAuthStore((state) => state.signIn);
  const { run, pending, error, clearError } = useAsyncAction();

  const login = useCallback(
    (credentials: LoginRequest) =>
      run(async () => {
        const result = await AuthService.login(credentials);
        await signIn(result);
        router.replace(ROLE_HOME_ROUTES[result.role]);
      }),
    [run, signIn],
  );

  return { login, pending, error, clearError };
}

/** Creates a customer account; resolves to true when the backend accepted it. */
export function useRegister() {
  const { run, pending, error, clearError } = useAsyncAction();

  const register = useCallback(
    (payload: RegisterRequest) =>
      run(async () => {
        await AuthService.register(payload);
      }),
    [run],
  );

  return { register, pending, error, clearError };
}
