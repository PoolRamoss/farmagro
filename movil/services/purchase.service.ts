import { httpClient } from './http-client';
import { toPurchase } from './mappers/transaction.mapper';
import { fetchAllPages } from './pagination';
import type { Purchase, PurchaseRequest } from '@/types/purchase.types';
import type { TransactionStatus } from '@/types/sale.types';
import { parseItem } from '@/utils/response-guards';

const RESOURCE = 'compras';
const BASE_PATH = '/purchases';

export const PurchaseService = {
  listByStatus(status: TransactionStatus, signal?: AbortSignal): Promise<Purchase[]> {
    return fetchAllPages(`${BASE_PATH}/status/${status}`, RESOURCE, toPurchase, { signal });
  },

  async update(id: number, payload: PurchaseRequest): Promise<Purchase> {
    const { data } = await httpClient.put<unknown>(`${BASE_PATH}/${id}`, payload);
    return parseItem(data, RESOURCE, toPurchase);
  },
};
