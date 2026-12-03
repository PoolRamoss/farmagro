import type { Href } from 'expo-router';
import { AUTH_SEGMENT, LOGIN_ROUTE, ROLE_GROUPS, ROLE_HOME_ROUTES, ROLE_SCREENS, TABS_SEGMENT } from '@/constants/routes';
import type { Role } from '@/types/person.types';

const ROLE_GROUP_SEGMENTS = new Set(Object.values(ROLE_GROUPS));

interface AccessContext {
  /** Route segments as expo-router reports them, e.g. ['(tabs)', '(seller)', 'profile'] or ['auth', 'login']. */
  segments: readonly string[];
  isAuthenticated: boolean;
  role: Role | null;
}

/** The role groups sit inside app/(tabs)/; access only depends on the role group and the screen after it. */
function withoutTabsGroup(segments: readonly string[]): readonly string[] {
  return segments[0] === TABS_SEGMENT ? segments.slice(1) : segments;
}

/**
 * The same screen inside the user's own role group, or the role's home when that group has no such screen.
 * On web a reload of an ambiguous URL (/, /profile) is resolved by expo-router to the first group that has it,
 * often another role's; sending the user home there lost the screen they were on.
 */
export function ownRoleRoute(segments: readonly string[], role: Role): Href {
  const screen = withoutTabsGroup(segments).slice(1).join('/');
  if (screen && ROLE_SCREENS[role].includes(screen)) return `/${ROLE_GROUPS[role]}/${screen}` as Href;
  return ROLE_HOME_ROUTES[role];
}

/**
 * Where the user must be sent for the current route, or null to stay.
 * Anonymous users only reach /auth; signed-in users never see /auth nor another role's tabs.
 */
export function resolveRedirect({ segments, isAuthenticated, role }: AccessContext): Href | null {
  const firstSegment = withoutTabsGroup(segments)[0];
  const inAuth = firstSegment === AUTH_SEGMENT;
  if (!isAuthenticated || !role) return inAuth ? null : LOGIN_ROUTE;
  if (inAuth || firstSegment === undefined) return ROLE_HOME_ROUTES[role];
  const inRoleGroup = firstSegment ? ROLE_GROUP_SEGMENTS.has(firstSegment) : false;
  if (inRoleGroup && firstSegment !== ROLE_GROUPS[role]) return ownRoleRoute(segments, role);
  return null;
}

export function canAccess(role: Role | null, allowedRoles: readonly Role[]): boolean {
  return role !== null && allowedRoles.includes(role);
}
