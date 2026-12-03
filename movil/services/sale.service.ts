import { httpClient } from './http-client';
import { toSale, toSaleDetail } from './mappers/transaction.mapper';
import { fetchAllPages } from './pagination';
import type { Sale, SaleDetail, SaleRequest, TransactionStatus } from '@/types/sale.types';
import { expectArray, isRecord, parseItem } from '@/utils/response-guards';

const RESOURCE = 'ventas';
const BASE_PATH = '/sales';
async function fetchList(path: string, signal?: AbortSignal): Promise<Sale[]> {
  const sales = await fetchAllPages(path, RESOURCE, toSale, { signal });
  return sales.sort((first, second) =>
    (second.saleDate ?? '').localeCompare(first.saleDate ?? '') || second.id - first.id,
  );
}

export const SaleService = {
  list(signal?: AbortSignal): Promise<Sale[]> {
    return fetchList(BASE_PATH, signal);
  },

  listByStatus(status: TransactionStatus, signal?: AbortSignal): Promise<Sale[]> {
    return fetchList(`${BASE_PATH}/status/${status}`, signal);
  },

  listByCustomer(customerId: string, signal?: AbortSignal): Promise<Sale[]> {
    return fetchList(`${BASE_PATH}/customer/${encodeURIComponent(customerId)}`, signal);
  },

  listBySeller(sellerId: string, signal?: AbortSignal): Promise<Sale[]> {
    return fetchList(`${BASE_PATH}/seller/${encodeURIComponent(sellerId)}`, signal);
  },

  async getDetails(saleId: number, signal?: AbortSignal): Promise<SaleDetail[]> {
    const { data } = await httpClient.get<unknown>(`${BASE_PATH}/${saleId}/details`, { signal });
    return expectArray(data, RESOURCE).filter(isRecord).map(toSaleDetail);
  },

  async create(payload: SaleRequest): Promise<Sale> {
    const { data } = await httpClient.post<unknown>(BASE_PATH, payload);
    return parseItem(data, RESOURCE, toSale);
  },

  async pay(saleId: number): Promise<void> {
    await httpClient.patch(`${BASE_PATH}/${saleId}/pay`);
  },

  async cancel(saleId: number): Promise<void> {
    await httpClient.patch(`${BASE_PATH}/${saleId}/cancel`);
  },
};
