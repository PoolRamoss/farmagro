import { httpClient } from './http-client';
import { toSupplier } from './mappers/supplier.mapper';
import { fetchAllPages } from './pagination';
import type { StatusFilter } from '@/types/person.types';
import type { Supplier, SupplierRequest } from '@/types/supplier.types';
import { parseItem } from '@/utils/response-guards';

const RESOURCE = 'proveedores';
const BASE_PATH = '/suppliers';

export const SupplierService = {
  list(status: StatusFilter, signal?: AbortSignal): Promise<Supplier[]> {
    return status === 'all'
      ? fetchAllPages(BASE_PATH, RESOURCE, toSupplier, { signal })
      : fetchAllPages(`${BASE_PATH}/status`, RESOURCE, toSupplier, { params: { active: status === 'active' }, signal });
  },

  async getById(id: string, signal?: AbortSignal): Promise<Supplier> {
    const { data } = await httpClient.get<unknown>(`${BASE_PATH}/${encodeURIComponent(id)}`, { signal });
    return parseItem(data, RESOURCE, toSupplier);
  },

  async create(payload: SupplierRequest): Promise<Supplier> {
    const { data } = await httpClient.post<unknown>(BASE_PATH, payload);
    return parseItem(data, RESOURCE, toSupplier);
  },

  async update(id: string, payload: SupplierRequest): Promise<Supplier> {
    const { data } = await httpClient.put<unknown>(`${BASE_PATH}/${encodeURIComponent(id)}`, payload);
    return parseItem(data, RESOURCE, toSupplier);
  },

  async deactivate(id: string): Promise<void> {
    await httpClient.patch(`${BASE_PATH}/${encodeURIComponent(id)}/delete`);
  },

  async restore(id: string): Promise<void> {
    await httpClient.patch(`${BASE_PATH}/${encodeURIComponent(id)}/restore`);
  },
};
