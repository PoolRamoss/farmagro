import { describe, expect, it } from 'vitest';

/**
 * Rule: every domain code exchanged with the backend is written once, in its constant. All other source
 * files use it by name (`USER_ROLE.customer`, `SALES_CHANNEL.web`, `DELIVERY_TYPE.pickup`...). Display
 * labels (`label: '...'`) are free text and are not checked. Tests may use the raw codes as fixtures.
 */
const DOMAIN_CONSTANTS = [
  { constant: 'USER_ROLE', file: '/src/shared/constants/roles.ts', codes: ['ADMIN', 'VEND', 'ALMAC', 'DELIV', 'CLIENT'] },
  { constant: 'SALES_CHANNEL', file: '/src/features/sales/constants/saleOptions.ts', codes: ['Store', 'WhatsApp', 'Web', 'Phone', 'Other'] },
  { constant: 'PAYMENT_METHOD', file: '/src/features/sales/constants/saleOptions.ts', codes: ['Cash', 'Transfer', 'Yape', 'Plin'] },
  { constant: 'VOUCHER_TYPE', file: '/src/features/sales/constants/saleOptions.ts', codes: ['RECEIPT', 'INVOICE'] },
  { constant: 'TRANSACTION_STATUS', file: '/src/shared/constants/transactionStatus.ts', codes: ['PAID', 'PENDING', 'CANCELLED'] },
  { constant: 'DELIVERY_STATUS', file: '/src/features/deliveries/types/delivery.types.ts', codes: ['PENDING', 'ON_THE_WAY', 'DELIVERED', 'CANCELLED'] },
  { constant: 'DELIVERY_TYPE', file: '/src/features/deliveries/types/delivery.types.ts', codes: ['Delivery', 'Pickup', 'Courier'] },
  { constant: 'DOCUMENT_TYPE', file: '/src/shared/constants/documents.ts', codes: ['DNI', 'CE', 'RUC', 'PAS'] },
];

const SOURCES = Object.entries(import.meta.glob<string>('/src/**/*.{ts,tsx}', { query: '?raw', import: 'default', eager: true }))
  .filter(([path]) => !path.includes('.test.') && !path.startsWith('/src/test/'));

/** Files allowed to write each code: the ones that declare it (PENDING and CANCELLED belong to two constants). */
const DECLARED_IN = new Map<string, Set<string>>();
for (const { file, codes } of DOMAIN_CONSTANTS) {
  for (const code of codes) DECLARED_IN.set(code, (DECLARED_IN.get(code) ?? new Set()).add(file));
}

function rawUses(code: string): string[] {
  const pattern = new RegExp(`(?<!label: )(['"])${code}\\1`);
  return SOURCES.filter(([path]) => !DECLARED_IN.get(code)?.has(path)).flatMap(([path, source]) =>
    source.split('\n').flatMap((line, index) => (pattern.test(line) ? [`${path}:${index + 1}`] : [])));
}

describe('domain codes are declared once and used by name', () => {
  it.each(DOMAIN_CONSTANTS)('$constant codes are written only where $constant is declared', ({ file, codes }) => {
    const declaration = SOURCES.find(([path]) => path === file)?.[1] ?? '';
    for (const code of codes) expect(declaration, `${code} is not declared in ${file}`).toContain(`'${code}'`);
    expect(codes.flatMap(rawUses)).toEqual([]);
  });
});
