import React from 'react';
import { Redirect, useSegments } from 'expo-router';
import { LoadingState } from '@/components/common/loading-state';
import { LOGIN_ROUTE } from '@/constants/routes';
import { useAuthStore } from '@/store/auth.store';
import type { Role } from '@/types/person.types';
import { canAccess, ownRoleRoute } from '@/utils/route-access';

interface RoleGuardProps {
  allowedRoles: readonly Role[];
  children: React.ReactNode;
}

/** Blocks a route group before it renders unless the restored session has one of `allowedRoles`. */
export function RoleGuard({ allowedRoles, children }: RoleGuardProps) {
  const status = useAuthStore((state) => state.status);
  const role = useAuthStore((state) => state.role);
  const segments = useSegments();

  if (status === 'restoring') return <LoadingState message="Verificando sesión..." />;
  if (status !== 'authenticated' || !role) return <Redirect href={LOGIN_ROUTE} />;
  // Another role's group (e.g. a web reload of /profile): open the same screen in the user's own group.
  if (!canAccess(role, allowedRoles)) return <Redirect href={ownRoleRoute(segments, role)} />;
  return <>{children}</>;
}
