import { describe, expect, it } from 'vitest';
import { ROUTES } from '../shared/constants/routes';
import { getAdminNavItems } from './navigation';

/** Rule: the admin menu only shows the screens each role may open (the routes are also guarded by ProtectedRoute). */
describe('the admin menu shows each role only its own screens', () => {
  const paths = (role: Parameters<typeof getAdminNavItems>[0]) => getAdminNavItems(role).map((item) => item.path);

  it('ADMIN sees every screen, Analytics included', () => {
    expect(paths('ADMIN')).toEqual([
      ROUTES.dashboard, ROUTES.persons, ROUTES.products, ROUTES.suppliers, ROUTES.sales,
      ROUTES.purchases, ROUTES.inventory, ROUTES.deliveries, ROUTES.analytics,
    ]);
  });

  it('a seller sees dashboard, products and sales', () => {
    expect(paths('VEND')).toEqual([ROUTES.dashboard, ROUTES.products, ROUTES.sales]);
  });

  it('a warehouse keeper sees dashboard, suppliers, purchases and inventory', () => {
    expect(paths('ALMAC')).toEqual([ROUTES.dashboard, ROUTES.suppliers, ROUTES.purchases, ROUTES.inventory]);
  });

  it('a courier sees dashboard and deliveries', () => {
    expect(paths('DELIV')).toEqual([ROUTES.dashboard, ROUTES.deliveries]);
  });

  it('a store customer sees no admin screen', () => {
    expect(paths('CLIENT')).toEqual([]);
  });
});
