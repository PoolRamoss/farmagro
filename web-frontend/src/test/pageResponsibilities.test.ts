import { describe, expect, it } from 'vitest';

/**
 * Rule: components keep one clear responsibility. A page renders: it gets its data and handlers from hooks, never
 * from a service or the HTTP client, and leaves catalogs and business rules to its screen hook. For example,
 * CheckoutPage takes the district catalog and whether the address and district fields apply from useCheckout, and
 * RegisterPage takes the whole form flow (cascade of locations, district, validation, submit) from useRegisterForm.
 */
const PAGES = Object.entries(import.meta.glob<string>('/src/features/*/pages/**/*.tsx', { query: '?raw', import: 'default', eager: true }))
  .filter(([path]) => !path.includes('.test.'));

const REACT_AND_ROUTER_HOOKS = new Set(['useState', 'useEffect', 'useMemo', 'useCallback', 'useRef', 'useId', 'useLocation', 'useNavigate', 'useParams']);

function hooksCalledBy(source: string): string[] {
  return [...new Set([...source.matchAll(/\b(use[A-Z]\w*)\(/g)].map((match) => match[1]))]
    .filter((hook) => !REACT_AND_ROUTER_HOOKS.has(hook));
}

function page(path: string): string {
  return PAGES.find(([file]) => file === path)?.[1] ?? '';
}

describe('components keep one clear responsibility: pages render what their hooks return', () => {
  it('reads every page of src/features', () => {
    expect(PAGES.length).toBeGreaterThan(15);
  });

  it('pages import no service and never call the HTTP client: their data comes from hooks', () => {
    const offenders = PAGES.filter(([, source]) => /from '[^']*\/services\/|httpClient/.test(source)).map(([path]) => path);
    expect(offenders).toEqual([]);
  });

  it('no page loads the location catalog itself: the screen hook of the page does it', () => {
    const offenders = PAGES.filter(([, source]) => /\buse(GeographicLocations|LocationCascade)\(/.test(source)).map(([path]) => path);
    expect(offenders).toEqual([]);
  });

  it('CheckoutPage only calls useCheckout and computes no delivery rule (showAddress and showDistrict come from the hook)', () => {
    const source = page('/src/features/storefront/pages/CheckoutPage.tsx');
    expect(hooksCalledBy(source)).toEqual(['useCheckout']);
    expect(source).not.toContain('DELIVERY_TYPE');
    expect(source).toContain('showAddress');
    expect(source).toContain('showDistrict');
  });

  it('RegisterPage only calls useRegisterForm and keeps no state of its own', () => {
    const source = page('/src/features/auth/pages/RegisterPage.tsx');
    expect(hooksCalledBy(source)).toEqual(['useRegisterForm']);
    expect(source).not.toMatch(/useState|setValues/);
  });

  it('DashboardPage, CatalogPage and InventoryPage render a single screen hook each', () => {
    expect(hooksCalledBy(page('/src/features/dashboard/pages/DashboardPage.tsx'))).toEqual(['useDashboardData']);
    expect(hooksCalledBy(page('/src/features/storefront/pages/CatalogPage.tsx'))).toEqual(['useCatalog']);
    expect(hooksCalledBy(page('/src/features/inventory/pages/InventoryPage.tsx'))).toEqual(['useInventoryList']);
  });
});
