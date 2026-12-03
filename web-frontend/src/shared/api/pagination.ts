export const DEFAULT_REMOTE_PAGE_SIZE = 50;
const MAX_REMOTE_PAGES = 20;

/**
 * Walks a page/size endpoint until a short page is returned, so screens can
 * filter and paginate the full collection consistently.
 */
export async function fetchAllPages<T>(
  fetchPage: (page: number, size: number) => Promise<T[]>,
  pageSize = DEFAULT_REMOTE_PAGE_SIZE,
): Promise<T[]> {
  const results: T[] = [];
  for (let page = 0; page < MAX_REMOTE_PAGES; page += 1) {
    const items = await fetchPage(page, pageSize);
    results.push(...items);
    if (items.length < pageSize) break;
  }
  return results;
}
