import { Stack } from 'expo-router';
import { RoleGuard } from '@/features/auth/components/role-guard';
import { ROLES } from '@/types/person.types';

/** Detail screens are shared by several roles; each screen narrows access further. */
export default function DetailsLayout() {
  return (
    <RoleGuard allowedRoles={ROLES}>
      <Stack screenOptions={{ headerShown: false, animation: 'slide_from_right' }} />
    </RoleGuard>
  );
}
