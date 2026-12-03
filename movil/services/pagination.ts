import { httpClient } from './http-client';
import { DEFAULT_PAGE_SIZE } from '@/constants/config';
import { expectArray, parseList, type UnknownRecord } from '@/utils/response-guards';

type QueryParams = Record<string, string | number | boolean>;

/**
 * Walks a page/size endpoint until a short page arrives. The backend caps every page at 100 rows,
 * so a single request would silently drop the rest of the collection.
 */
export async function fetchAllPages<T>(
  path: string,
  resourceLabel: string,
  parse: (item: UnknownRecord) => T | null,
  options: { params?: QueryParams; signal?: AbortSignal } = {},
): Promise<T[]> {
  const items: T[] = [];
  for (let page = 0; ; page += 1) {
    const { data } = await httpClient.get<unknown>(path, {
      params: { ...options.params, page, size: DEFAULT_PAGE_SIZE },
      signal: options.signal,
    });
    const rawPage = expectArray(data, resourceLabel);
    items.push(...parseList(rawPage, resourceLabel, parse));
    if (rawPage.length < DEFAULT_PAGE_SIZE) return items;
  }
}
