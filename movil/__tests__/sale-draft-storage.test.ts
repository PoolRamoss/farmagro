import { Platform } from 'react-native';
import { loadSaleDraft, parsePersistedSaleDraft, saveSaleDraft, type PersistedSaleDraft } from '@/features/sales/utils/sale-draft-storage';
import type { Person } from '@/types/person.types';

const CUSTOMER: Person = { id: 'PER006', documentType: 'DNI', documentNumber: '12345678', firstNames: 'Ana',
  lastNames: 'Rojas', phone: '987654321', email: 'ana@farmagro.pe', role: 'CLIENT', active: true };

const DRAFT: PersistedSaleDraft = {
  lines: [{
    key: 'PST001', productId: 'PRD001', productName: 'Glifosato', presentationId: 'PST001',
    presentationLabel: '1 L', unitPrice: 45, availableStock: 30, quantity: 3,
  }],
  customer: CUSTOMER,
  saleDate: '2026-11-21',
  paymentMethod: 'Yape',
  salesChannel: 'WhatsApp',
  discount: '5',
  notes: 'Entregar en chacra',
};

function useFakeWebSession(): Map<string, string> {
  const values = new Map<string, string>();
  const fake = {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => void values.set(key, value),
    removeItem: (key: string) => void values.delete(key),
  };
  Object.defineProperty(globalThis, 'window', { value: { sessionStorage: fake }, configurable: true, writable: true });
  return values;
}

describe('sale draft kept across a web reload', () => {
  const originalOS = Platform.OS;
  const originalWindow = (globalThis as { window?: unknown }).window;

  afterEach(() => {
    Object.defineProperty(Platform, 'OS', { value: originalOS, configurable: true });
    Object.defineProperty(globalThis, 'window', { value: originalWindow, configurable: true, writable: true });
  });

  it('brings back the cart, customer and payment data of the same seller on web', () => {
    Object.defineProperty(Platform, 'OS', { value: 'web', configurable: true });
    useFakeWebSession();

    saveSaleDraft('PER002', DRAFT);

    expect(loadSaleDraft('PER002')).toEqual(DRAFT);
    expect(loadSaleDraft('PER003')).toBeNull();
  });

  it('forgets the copy once the draft is empty again (sale confirmed or discarded)', () => {
    Object.defineProperty(Platform, 'OS', { value: 'web', configurable: true });
    const values = useFakeWebSession();

    saveSaleDraft('PER002', DRAFT);
    saveSaleDraft('PER002', { ...DRAFT, lines: [], customer: null, discount: '', notes: '' });

    expect(values.size).toBe(0);
    expect(loadSaleDraft('PER002')).toBeNull();
  });

  it('keeps nothing on native, where a reload cannot happen', () => {
    const values = useFakeWebSession();

    saveSaleDraft('PER002', DRAFT);

    expect(values.size).toBe(0);
    expect(loadSaleDraft('PER002')).toBeNull();
  });

  it('drops malformed lines and unknown options instead of breaking the screen', () => {
    const parsed = parsePersistedSaleDraft({
      ...DRAFT,
      lines: [DRAFT.lines[0], { key: 'x' }, 'basura'],
      customer: { name: 'sin id' },
      paymentMethod: 'Bitcoin',
    });
    expect(parsed?.lines).toEqual(DRAFT.lines);
    expect(parsed?.customer).toBeNull();
    expect(parsed?.paymentMethod).toBe('Cash');
    expect(parsePersistedSaleDraft('{"roto"')).toBeNull();
  });

  it('drops a restored customer that lost a field the sale needs, so the seller picks it again', () => {
    const restore = (customer: unknown) => parsePersistedSaleDraft({ ...DRAFT, customer })?.customer;

    expect(restore({ ...CUSTOMER, documentType: 'NIT' })).toBeNull();
    expect(restore({ ...CUSTOMER, documentNumber: '' })).toBeNull();
    expect(restore({ ...CUSTOMER, firstNames: 42 })).toBeNull();
    expect(restore({ ...CUSTOMER, role: 'GUEST' })).toBeNull();
    expect(restore({ ...CUSTOMER, customer: { address: 'Av. Lima 123', ubigeoId: '150101' } })).toEqual({
      ...CUSTOMER,
      customer: { address: 'Av. Lima 123', ubigeoId: 150101 },
    });
  });
});
