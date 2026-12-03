import type { ApiResource } from '../../../shared/api/apiResources';
import { httpClient } from '../../../shared/api/httpClient';
import { fetchAllPages } from '../../../shared/api/pagination';
import { pathSegment } from '../../../shared/api/path';
import {
  expectArray,
  expectRecord,
  isRecord,
  readBoolean,
  readOptionalNumber,
  readOptionalString,
  readString,
} from '../../../shared/api/responseGuards';
import { DOCUMENT_TYPE, isDocumentType } from '../../../shared/constants/documents';
import { isUserRole, type UserRole } from '../../../shared/constants/roles';
import type { Person, PersonRequest } from '../types/person.types';

const RESOURCE: ApiResource = 'persons';

function toPerson(value: unknown): Person | null {
  if (!isRecord(value)) return null;
  const id = readString(value, 'id');
  const role = value.role;
  if (!id || !isUserRole(role)) return null;
  const documentType = readString(value, 'documentType');
  return {
    id,
    role,
    documentType: isDocumentType(documentType) ? documentType : DOCUMENT_TYPE.dni,
    documentNumber: readString(value, 'documentNumber'),
    firstNames: readString(value, 'firstNames'),
    lastNames: readString(value, 'lastNames'),
    phone: readString(value, 'phone'),
    email: readString(value, 'email'),
    avatarUrl: readOptionalString(value, 'avatarUrl'),
    lastLogin: readOptionalString(value, 'lastLogin'),
    status: readBoolean(value, 'status', true),
    createdAt: readOptionalString(value, 'createdAt'),
    updatedAt: readOptionalString(value, 'updatedAt'),
    customer: isRecord(value.customer)
      ? {
          address: readOptionalString(value.customer, 'address'),
          ubigeoId: readOptionalNumber(value.customer, 'ubigeoId'),
        }
      : undefined,
  };
}

function toPersonList(data: unknown): Person[] {
  return expectArray(data, RESOURCE).map(toPerson).filter((person): person is Person => person !== null);
}

function toRequiredPerson(data: unknown): Person {
  const person = toPerson(expectRecord(data, RESOURCE));
  if (!person) throw new Error('La persona devuelta por el servidor está incompleta.');
  return person;
}

/**
 * Functional API client for persons (`/persons`). Every method, path, query parameter and body field used here is
 * declared in docs/api/functional-api.openapi.json; src/test/functionalApiContract.test.ts checks each call.
 */
export const personService = {
  /** Loads every person walking the paginated endpoint. */
  getAll: (signal?: AbortSignal) =>
    fetchAllPages((page, size) =>
      httpClient.get<unknown>('/persons', { params: { page, size }, signal }).then((r) => toPersonList(r.data)),
    ),

  getByStatus: (active: boolean, signal?: AbortSignal) =>
    fetchAllPages((page, size) =>
      httpClient.get<unknown>('/persons/status', { params: { active, page, size }, signal }).then((r) => toPersonList(r.data)),
    ),

  getByRole: (role: UserRole, signal?: AbortSignal) =>
    fetchAllPages((page, size) =>
      httpClient.get<unknown>(`/persons/role/${pathSegment(role, 'rol')}`, { params: { page, size }, signal })
        .then((r) => toPersonList(r.data)),
    ),

  create: (request: PersonRequest) =>
    httpClient.post<unknown>('/persons', request).then((r) => toRequiredPerson(r.data)),

  update: (id: string, request: PersonRequest) =>
    httpClient.put<unknown>(`/persons/${pathSegment(id)}`, request).then((r) => toRequiredPerson(r.data)),

  deactivate: (id: string) => httpClient.patch(`/persons/${pathSegment(id)}/delete`).then(() => undefined),

  restore: (id: string) => httpClient.patch(`/persons/${pathSegment(id)}/restore`).then(() => undefined),
};
