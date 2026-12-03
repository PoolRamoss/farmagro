import { describe, expect, it } from 'vitest';

/**
 * Rule: props, forms and state are typed without escape hatches. A `<select>` bound to a domain code never casts
 * `event.target.value` with `as`: `onValidOption(guard, apply)` (src/shared/utils/formEvents.ts) checks the value
 * with the guard of its code (`isSalesChannel`, `isPaymentMethod`, `isUserRole`...) before it reaches the typed
 * state. Application code has no `any` (ESLint also rejects it with `@typescript-eslint/no-explicit-any`).
 */
const SOURCES = Object.entries(import.meta.glob<string>('/src/**/*.{ts,tsx}', { query: '?raw', import: 'default', eager: true }))
  .filter(([path]) => !path.includes('.test.') && !path.startsWith('/src/test/'));

function linesMatching(pattern: RegExp): string[] {
  return SOURCES.flatMap(([path, source]) => source.split('\n').flatMap((line, index) => (pattern.test(line) ? [`${path}:${index + 1}`] : [])));
}

describe('props, forms and state are typed (no casts of form values, no any)', () => {
  it('no form event casts its value with `as`: every select value goes through a type guard', () => {
    expect(linesMatching(/\.value as\b/)).toEqual([]);
  });

  it('the selects bound to domain codes use onValidOption with the guard of their code', () => {
    const uses = linesMatching(/onValidOption\(is[A-Z]\w+,/);
    expect(uses.length).toBeGreaterThanOrEqual(10);
    for (const file of [
      '/src/features/sales/components/NewSaleModal.tsx',
      '/src/features/sales/components/EditSaleModal.tsx',
      '/src/features/storefront/pages/CheckoutPage.tsx',
      '/src/features/persons/components/PersonFormModal.tsx',
      '/src/features/deliveries/components/DeliveryFormModal.tsx',
      '/src/features/auth/hooks/useRegisterForm.ts',
    ]) {
      expect(uses.some((use) => use.startsWith(`${file}:`)), file).toBe(true);
    }
  });

  it('application code declares nothing as `any`', () => {
    expect(linesMatching(/:\s*any\b|\bas any\b|<any>/)).toEqual([]);
  });
});
