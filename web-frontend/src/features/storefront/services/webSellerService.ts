import { USER_ROLE, type UserRole } from '../../../shared/constants/roles';
import { personService } from '../../persons/services/personService';
import type { Person } from '../../persons/types/person.types';

/** Roles the backend accepts as the seller of a sale, in the order tried for online orders. */
export const WEB_SELLER_ROLES: readonly UserRole[] = [USER_ROLE.seller, USER_ROLE.admin];

export const NO_WEB_SELLER_MESSAGE =
  'En este momento no hay un vendedor activo para registrar tu pedido. Inténtalo más tarde o contáctanos.';

/** Active account with the lowest id, so every online order goes to the same seller. */
export function pickWebSeller(persons: readonly Person[], role: UserRole): Person | undefined {
  return persons
    .filter((person) => person.role === role && person.status)
    .sort((first, second) => first.id.localeCompare(second.id, 'en', { numeric: true }))[0];
}

export const webSellerService = {
  /**
   * Seller that registers an online order, asked to the backend when the order is placed: the
   * first active vendor or, if there is none, the first active administrator. No account id is
   * built into the browser bundle.
   */
  async findSellerId(): Promise<string> {
    for (const role of WEB_SELLER_ROLES) {
      const seller = pickWebSeller(await personService.getByRole(role), role);
      if (seller) return seller.id;
    }
    throw new Error(NO_WEB_SELLER_MESSAGE);
  },
};
