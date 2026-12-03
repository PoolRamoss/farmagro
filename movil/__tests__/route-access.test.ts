import { DETAIL_ID_PATTERNS, LOGIN_ROUTE, ROLE_GROUPS, ROLE_HOME_ROUTES, ROLE_SCREENS, TABS_SEGMENT } from '@/constants/routes';
import { ROLES } from '@/types/person.types';
import { validatePersonForm } from '@/features/persons/utils/person-validation';
import { EMPTY_PERSON_FORM, toPersonRequest } from '@/services/mappers/person.mapper';
import { resolveRedirect } from '@/utils/route-access';
import { readIdParam } from '@/utils/route-params';

// expo-router reports the role groups inside app/(tabs)/ as ['(tabs)', '(role)', 'screen'].
const tabs = (...segments: string[]) => ['(tabs)', ...segments];

describe('resolveRedirect', () => {
  it('sends anonymous users to login from any private route', () => {
    expect(resolveRedirect({ segments: tabs('(admin)'), isAuthenticated: false, role: null })).toBe(LOGIN_ROUTE);
    expect(resolveRedirect({ segments: ['details'], isAuthenticated: false, role: null })).toBe(LOGIN_ROUTE);
    expect(resolveRedirect({ segments: ['auth'], isAuthenticated: false, role: null })).toBeNull();
  });

  it("keeps signed-in users out of the login screen and other roles' tabs", () => {
    expect(resolveRedirect({ segments: ['auth'], isAuthenticated: true, role: 'VEND' })).toBe(ROLE_HOME_ROUTES.VEND);
    expect(resolveRedirect({ segments: tabs('(admin)'), isAuthenticated: true, role: 'CLIENT' })).toBe(ROLE_HOME_ROUTES.CLIENT);
    expect(resolveRedirect({ segments: tabs('(customer)'), isAuthenticated: true, role: 'CLIENT' })).toBeNull();
    expect(resolveRedirect({ segments: ['details'], isAuthenticated: true, role: 'ALMAC' })).toBeNull();
  });

  it('keeps the screen when a web reload resolves an ambiguous URL to another role group', () => {
    // /profile exists in four groups; expo-router picks (courier) for a seller who reloads it.
    expect(resolveRedirect({ segments: tabs('(courier)', 'profile'), isAuthenticated: true, role: 'VEND' })).toBe('/(seller)/profile');
    expect(resolveRedirect({ segments: tabs('(seller)', 'profile'), isAuthenticated: true, role: 'VEND' })).toBeNull();
    // "/" is every group's index: the user's own index is their home.
    expect(resolveRedirect({ segments: tabs('(admin)'), isAuthenticated: true, role: 'VEND' })).toBe(ROLE_HOME_ROUTES.VEND);
    // A screen the role does not have still goes home.
    expect(resolveRedirect({ segments: tabs('(admin)', 'reports'), isAuthenticated: true, role: 'ALMAC' })).toBe(ROLE_HOME_ROUTES.ALMAC);
  });

  it('sends a signed-in user home when the tabs group opens without a role group', () => {
    expect(resolveRedirect({ segments: tabs(), isAuthenticated: true, role: 'DELIV' })).toBe(ROLE_HOME_ROUTES.DELIV);
    expect(resolveRedirect({ segments: tabs(), isAuthenticated: false, role: null })).toBe(LOGIN_ROUTE);
  });
});

// The project has no Node typings; jest runs from the project root, so a relative path reaches app/.
const fs = jest.requireActual<{ readdirSync: (path: string) => string[] }>('fs');

describe('ROLE_SCREENS', () => {
  it('lists exactly the tab screens of every role group in app/(tabs)/', () => {
    for (const role of ROLES) {
      const files = fs.readdirSync(`app/${TABS_SEGMENT}/${ROLE_GROUPS[role]}`)
        .filter((file) => file.endsWith('.tsx') && file !== '_layout.tsx' && file !== 'index.tsx')
        .map((file) => file.replace(/\.tsx$/, ''));
      expect([...ROLE_SCREENS[role]].sort()).toEqual(files.sort());
    }
  });
});

describe('readIdParam', () => {
  it('accepts only ids that match the backend format', () => {
    expect(readIdParam('PER001', DETAIL_ID_PATTERNS.person)).toBe('PER001');
    expect(readIdParam('PRD001', DETAIL_ID_PATTERNS.person)).toBeNull();
    expect(readIdParam('../admin', DETAIL_ID_PATTERNS.product)).toBeNull();
    expect(readIdParam(['PER001', 'PER002'], DETAIL_ID_PATTERNS.person)).toBeNull();
    expect(readIdParam(undefined, DETAIL_ID_PATTERNS.supplier)).toBeNull();
  });
});

describe('person form', () => {
  const validValues = {
    ...EMPTY_PERSON_FORM,
    documentNumber: '12345678',
    firstNames: 'Ana',
    phone: '987654321',
    email: 'ana@farmagro.com',
    role: 'VEND' as const,
  };

  it('requires a password only when creating', () => {
    expect(validatePersonForm(validValues, false).password).toBeDefined();
    expect(validatePersonForm(validValues, true).password).toBeUndefined();
  });

  it('matches backend document rules and requires surnames only for natural persons', () => {
    expect(validatePersonForm({ ...validValues, documentNumber: '1234' }, true).documentNumber).toMatch(/DNI/);
    expect(validatePersonForm({ ...validValues, documentType: 'RUC', documentNumber: '20123456789' }, true).lastNames).toBeUndefined();
    expect(validatePersonForm({ ...validValues, lastNames: '' }, true).lastNames).toBeDefined();
    expect(validatePersonForm({ ...validValues, documentType: 'CE', documentNumber: 'AB1234' }, true).documentNumber).toBeUndefined();
  });

  it('requires address and ubigeo for customers and sends them as the customer block', () => {
    const customerValues = { ...validValues, role: 'CLIENT' as const, password: 'secret1' };
    expect(validatePersonForm(customerValues, false)).toMatchObject({ address: expect.any(String), ubigeoId: expect.any(String) });

    const request = toPersonRequest({ ...customerValues, address: ' Av. Lima 1 ', ubigeoId: '15' });
    expect(request.customer).toEqual({ address: 'Av. Lima 1', ubigeoId: 15 });
    expect(request.passwordHash).toBe('secret1');
  });

  it('omits the customer block and an empty password for staff edits', () => {
    const request = toPersonRequest(validValues);
    expect(request).not.toHaveProperty('customer');
    expect(request).not.toHaveProperty('passwordHash');
  });
});
