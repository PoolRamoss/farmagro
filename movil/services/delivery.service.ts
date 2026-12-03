import { httpClient } from './http-client';
import { toDelivery } from './mappers/transaction.mapper';
import type { Delivery, DeliveryRequest, DeliveryStatus } from '@/types/delivery.types';
import { parseItem, parseList } from '@/utils/response-guards';

const RESOURCE = 'entregas';
const BASE_PATH = '/deliveries';

export const DeliveryService = {
  async list(signal?: AbortSignal): Promise<Delivery[]> {
    const { data } = await httpClient.get<unknown>(BASE_PATH, { signal });
    return parseList(data, RESOURCE, toDelivery);
  },

  async listByStatus(status: DeliveryStatus, signal?: AbortSignal): Promise<Delivery[]> {
    const { data } = await httpClient.get<unknown>(`${BASE_PATH}/status/${status}`, { signal });
    return parseList(data, RESOURCE, toDelivery);
  },

  async listBySale(saleId: number, signal?: AbortSignal): Promise<Delivery[]> {
    const { data } = await httpClient.get<unknown>(`${BASE_PATH}/sale/${saleId}`, { signal });
    return parseList(data, RESOURCE, toDelivery);
  },

  async update(id: number, payload: DeliveryRequest): Promise<Delivery> {
    const { data } = await httpClient.put<unknown>(`${BASE_PATH}/${id}`, payload);
    return parseItem(data, RESOURCE, toDelivery);
  },

  async cancel(id: number): Promise<void> {
    await httpClient.patch(`${BASE_PATH}/${id}/cancel`);
  },

  async restore(id: number): Promise<void> {
    await httpClient.patch(`${BASE_PATH}/${id}/restore`);
  },
};
