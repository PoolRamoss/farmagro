import { Navigate, Outlet, useLocation } from 'react-router-dom';
import type { UserRole } from '../../../shared/constants/roles';
import { ROUTES } from '../../../shared/constants/routes';
import { useAuthStore } from '../store/authStore';
import { getHomeRouteForRole } from '../utils/authRedirects';

interface ProtectedRouteProps {
  allowedRoles: UserRole[];
}

/**
 * Guards private routes. Without a session (never signed in, logged out or
 * expired) it sends the user to login, remembering where they wanted to go;
 * with a session but the wrong role it returns them to their own home.
 */
export default function ProtectedRoute({ allowedRoles }: ProtectedRouteProps) {
  const { user, initialized } = useAuthStore();
  const location = useLocation();

  if (!initialized) return null;

  if (!user) {
    return <Navigate to={ROUTES.login} replace state={{ from: location.pathname }} />;
  }

  if (!allowedRoles.includes(user.role)) {
    return <Navigate to={getHomeRouteForRole(user.role)} replace />;
  }

  return <Outlet />;
}
