import { useNavigate } from 'react-router-dom';
import { ROLE_LABELS } from '../../shared/constants/roles';
import { ROUTES } from '../../shared/constants/routes';
import { getInitials } from '../../shared/utils/format';
import { useAuthStore } from '../../features/auth/store/authStore';
import AdminLayout from '../layouts/AdminLayout';
import { getAdminNavItems } from '../navigation';

/** Composition root of the admin area: connects the session store to the layout. */
export default function AdminShell() {
  const { user, logout } = useAuthStore();
  const navigate = useNavigate();

  if (!user) return null;

  const handleLogout = () => {
    logout();
    navigate(ROUTES.login, { replace: true });
  };

  return (
    <AdminLayout
      user={{
        fullName: `${user.firstNames} ${user.lastNames}`.trim(),
        initials: getInitials(user.firstNames, user.lastNames) || '??',
        roleLabel: ROLE_LABELS[user.role],
      }}
      navItems={getAdminNavItems(user.role)}
      onLogout={handleLogout}
    />
  );
}
