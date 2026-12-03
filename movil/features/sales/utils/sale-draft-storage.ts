import { Platform } from 'react-native';
import { PERSON_DOCUMENT_TYPES, ROLES, type CustomerProfile, type Person } from '@/types/person.types';
import { PAYMENT_METHODS, SALES_CHANNELS } from '@/types/sale.types';
import {
  isRecord,
  readBoolean,
  readEnum,
  readNumber,
  readOptionalNumber,
  readOptionalString,
  readString,
} from '@/utils/response-guards';
import type { CartLine, SaleDraft } from './sale-draft';

/** What a reload must not lose: everything the seller typed or picked (the seller comes from the session). */
export type PersistedSaleDraft = Omit<SaleDraft, 'sellerId'>;

const KEY_PREFIX = 'farmagro_sale_draft_';

/**
 * Only web reloads lose the screen state, so only web keeps a copy. sessionStorage lives as long as the tab:
 * an F5 keeps the cart, closing the tab forgets it, and another seller on the same browser never sees it.
 */
function webSessionStorage(): Storage | null {
  if (Platform.OS !== 'web' || typeof window === 'undefined') return null;
  try {
    return window.sessionStorage;
  } catch {
    // Storage blocked by the browser (private mode, policies): the screen just starts empty.
    return null;
  }
}

function toCartLine(value: unknown): CartLine | null {
  if (!isRecord(value)) return null;
  const line: CartLine = {
    key: readString(value, 'key'),
    productId: readString(value, 'productId'),
    productName: readString(value, 'productName'),
    presentationId: readString(value, 'presentationId'),
    presentationLabel: readString(value, 'presentationLabel'),
    unitPrice: readNumber(value, 'unitPrice'),
    availableStock: readNumber(value, 'availableStock'),
    quantity: readNumber(value, 'quantity'),
  };
  return line.key && line.productId && line.quantity > 0 ? line : null;
}

function toCustomerProfile(value: unknown): CustomerProfile | undefined {
  if (!isRecord(value)) return undefined;
  return { address: readString(value, 'address'), ubigeoId: readOptionalNumber(value, 'ubigeoId') };
}

/**
 * The customer decides the voucher type (RUC → invoice) and is shown by name and document, so a restored one must
 * still carry a valid id, role, document type, document number and first names; otherwise the seller picks it again.
 */
function toRestoredCustomer(value: unknown): Person | null {
  if (!isRecord(value)) return null;
  const id = readOptionalString(value, 'id');
  const role = readEnum(value, 'role', ROLES);
  const documentType = readEnum(value, 'documentType', PERSON_DOCUMENT_TYPES);
  const documentNumber = readOptionalString(value, 'documentNumber');
  const firstNames = readOptionalString(value, 'firstNames');
  if (!id || !role || !documentType || !documentNumber || !firstNames) return null;
  return {
    id,
    role,
    documentType,
    documentNumber,
    firstNames,
    lastNames: readString(value, 'lastNames'),
    phone: readString(value, 'phone'),
    email: readString(value, 'email'),
    avatarUrl: readOptionalString(value, 'avatarUrl'),
    active: readBoolean(value, 'active', true),
    lastLogin: readOptionalString(value, 'lastLogin'),
    customer: toCustomerProfile(value.customer),
  };
}

/** Restored drafts are untrusted input: anything malformed is dropped instead of breaking the screen. */
export function parsePersistedSaleDraft(value: unknown): PersistedSaleDraft | null {
  if (!isRecord(value) || !Array.isArray(value.lines)) return null;
  const lines = value.lines.map(toCartLine).filter((line): line is CartLine => line !== null);
  return {
    lines,
    customer: toRestoredCustomer(value.customer),
    saleDate: readString(value, 'saleDate'),
    paymentMethod: readEnum(value, 'paymentMethod', PAYMENT_METHODS) ?? 'Cash',
    salesChannel: readEnum(value, 'salesChannel', SALES_CHANNELS) ?? 'Store',
    discount: readString(value, 'discount'),
    notes: readString(value, 'notes'),
  };
}

export function isEmptySaleDraft(draft: PersistedSaleDraft): boolean {
  return draft.lines.length === 0 && !draft.customer && draft.discount.trim() === '' && draft.notes.trim() === '';
}

export function loadSaleDraft(sellerId: string): PersistedSaleDraft | null {
  const raw = webSessionStorage()?.getItem(`${KEY_PREFIX}${sellerId}`);
  if (!raw) return null;
  try {
    const draft = parsePersistedSaleDraft(JSON.parse(raw));
    return draft && !isEmptySaleDraft(draft) ? draft : null;
  } catch {
    return null;
  }
}

/** Keeps the draft for a reload; an empty draft (new or just confirmed) removes the copy. */
export function saveSaleDraft(sellerId: string, draft: PersistedSaleDraft): void {
  const store = webSessionStorage();
  if (!store || !sellerId) return;
  const key = `${KEY_PREFIX}${sellerId}`;
  try {
    if (isEmptySaleDraft(draft)) store.removeItem(key);
    else store.setItem(key, JSON.stringify(draft));
  } catch {
    // Quota or blocked storage: losing the copy only means a reload starts empty, as before.
  }
}
