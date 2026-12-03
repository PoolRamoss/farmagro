import { httpClient } from './http-client';
import { toPerson } from './mappers/person.mapper';
import { fetchAllPages } from './pagination';
import type { Person, PersonRequest, Role, StatusFilter } from '@/types/person.types';
import { parseItem } from '@/utils/response-guards';

const RESOURCE = 'personas';
const BASE_PATH = '/persons';

export interface PersonQuery {
  status: StatusFilter;
  role?: Role;
}

function resolveListPath({ status, role }: PersonQuery): string {
  if (role) return status === 'all' ? `${BASE_PATH}/role/${role}` : `${BASE_PATH}/role/${role}/status`;
  return status === 'all' ? BASE_PATH : `${BASE_PATH}/status`;
}

export const PersonService = {
  list(query: PersonQuery, signal?: AbortSignal): Promise<Person[]> {
    const params: Record<string, boolean> = query.status === 'all' ? {} : { active: query.status === 'active' };
    return fetchAllPages(resolveListPath(query), RESOURCE, toPerson, { params, signal });
  },

  async getById(id: string, signal?: AbortSignal): Promise<Person> {
    const { data } = await httpClient.get<unknown>(`${BASE_PATH}/${encodeURIComponent(id)}`, { signal });
    return parseItem(data, RESOURCE, toPerson);
  },

  async create(payload: PersonRequest): Promise<Person> {
    const { data } = await httpClient.post<unknown>(BASE_PATH, payload);
    return parseItem(data, RESOURCE, toPerson);
  },

  async update(id: string, payload: PersonRequest): Promise<Person> {
    const { data } = await httpClient.put<unknown>(`${BASE_PATH}/${encodeURIComponent(id)}`, payload);
    return parseItem(data, RESOURCE, toPerson);
  },

  async deactivate(id: string): Promise<void> {
    await httpClient.patch(`${BASE_PATH}/${encodeURIComponent(id)}/delete`);
  },

  async restore(id: string): Promise<void> {
    await httpClient.patch(`${BASE_PATH}/${encodeURIComponent(id)}/restore`);
  },
};
