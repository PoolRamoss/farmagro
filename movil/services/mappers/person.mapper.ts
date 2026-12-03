import {
  PERSON_DOCUMENT_TYPES,
  ROLES,
  type CustomerProfile,
  type Person,
  type PersonFormValues,
  type PersonRequest,
} from '@/types/person.types';
import {
  isRecord,
  readBoolean,
  readEnum,
  readOptionalNumber,
  readOptionalString,
  readString,
  type UnknownRecord,
} from '@/utils/response-guards';

function toCustomerProfile(value: unknown): CustomerProfile | undefined {
  if (!isRecord(value)) return undefined;
  return { address: readString(value, 'address'), ubigeoId: readOptionalNumber(value, 'ubigeoId') };
}

/** Returns null when the record lacks the id, role or document type the screens rely on. */
export function toPerson(record: UnknownRecord): Person | null {
  const id = readOptionalString(record, 'id');
  const role = readEnum(record, 'role', ROLES);
  const documentType = readEnum(record, 'documentType', PERSON_DOCUMENT_TYPES);
  if (!id || !role || !documentType) return null;
  return {
    id,
    role,
    documentType,
    documentNumber: readString(record, 'documentNumber'),
    firstNames: readString(record, 'firstNames'),
    lastNames: readString(record, 'lastNames'),
    phone: readString(record, 'phone'),
    email: readString(record, 'email'),
    avatarUrl: readOptionalString(record, 'avatarUrl'),
    active: readBoolean(record, 'status', true),
    lastLogin: readOptionalString(record, 'lastLogin'),
    customer: toCustomerProfile(record.customer),
  };
}

export function getFullName(person: Pick<Person, 'firstNames' | 'lastNames'>): string {
  return `${person.firstNames} ${person.lastNames}`.trim();
}

export const EMPTY_PERSON_FORM: PersonFormValues = {
  documentType: 'DNI',
  documentNumber: '',
  firstNames: '',
  lastNames: '',
  phone: '',
  email: '',
  role: 'CLIENT',
  password: '',
  address: '',
  ubigeoId: '',
};

export function toPersonFormValues(person: Person): PersonFormValues {
  return {
    documentType: person.documentType,
    documentNumber: person.documentNumber,
    firstNames: person.firstNames,
    lastNames: person.lastNames,
    phone: person.phone,
    email: person.email,
    role: person.role,
    password: '',
    address: person.customer?.address ?? '',
    ubigeoId: person.customer?.ubigeoId ? String(person.customer.ubigeoId) : '',
  };
}

/** Builds the API payload; the customer block is only sent for CLIENT accounts. */
export function toPersonRequest(values: PersonFormValues): PersonRequest {
  const password = values.password.trim();
  return {
    documentType: values.documentType,
    documentNumber: values.documentNumber.trim(),
    firstNames: values.firstNames.trim(),
    lastNames: values.lastNames.trim(),
    phone: values.phone.trim(),
    email: values.email.trim(),
    role: values.role,
    ...(password ? { passwordHash: password } : {}),
    ...(values.role === 'CLIENT'
      ? { customer: { address: values.address.trim(), ubigeoId: Number(values.ubigeoId) } }
      : {}),
  };
}
