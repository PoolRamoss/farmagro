import { isRecord, readOptionalString } from '../../../shared/api/responseGuards';
import { ROUTES } from '../../../shared/constants/routes';
import { USER_ROLE, type UserRole } from '../../../shared/constants/roles';

/** Router state that sends the user back, after signing in, to the page they asked for. */
export interface LoginLocationState {
  from?: string;
}

/** Landing page for each role after signing in. */
export function getHomeRouteForRole(role: UserRole): string {
  return role === USER_ROLE.customer ? ROUTES.home : ROUTES.dashboard;
}

/**
 * Reads the router state of the login page. `location.state` may hold anything (or nothing),
 * so `from` is only taken when the state is an object with a non-empty string in it.
 */
export function readLoginLocationState(state: unknown): LoginLocationState {
  return isRecord(state) ? { from: readOptionalString(state, 'from') } : {};
}
