import { httpClient } from './http-client';
import { toProduct } from './mappers/product.mapper';
import { fetchAllPages } from './pagination';
import type { Product, ProductRequest, ProductStatusFilter } from '@/types/product.types';
import { parseItem } from '@/utils/response-guards';

const RESOURCE = 'productos';
const BASE_PATH = '/products';

const LIST_PATHS: Record<ProductStatusFilter, string> = {
  all: BASE_PATH,
  active: `${BASE_PATH}/active`,
  inactive: `${BASE_PATH}/deleted`,
};

export const ProductService = {
  list(status: ProductStatusFilter, signal?: AbortSignal): Promise<Product[]> {
    return fetchAllPages(LIST_PATHS[status], RESOURCE, toProduct, { signal });
  },

  async getById(id: string, signal?: AbortSignal): Promise<Product> {
    const { data } = await httpClient.get<unknown>(`${BASE_PATH}/${encodeURIComponent(id)}`, { signal });
    return parseItem(data, RESOURCE, toProduct);
  },

  async create(payload: ProductRequest): Promise<Product> {
    const { data } = await httpClient.post<unknown>(BASE_PATH, payload);
    return parseItem(data, RESOURCE, toProduct);
  },

  async update(id: string, payload: ProductRequest): Promise<Product> {
    const { data } = await httpClient.put<unknown>(`${BASE_PATH}/${encodeURIComponent(id)}`, payload);
    return parseItem(data, RESOURCE, toProduct);
  },

  async deactivate(id: string): Promise<void> {
    await httpClient.patch(`${BASE_PATH}/${encodeURIComponent(id)}/delete`);
  },

  async restore(id: string): Promise<void> {
    await httpClient.patch(`${BASE_PATH}/${encodeURIComponent(id)}/restore`);
  },
};
