import { useCallback, useMemo, useState } from 'react';

export const DEFAULT_PAGE_SIZE = 10;

/**
 * Client-side pagination synchronized with the active filters: whenever
 * `filterKey` changes the list returns to page 1, without an extra effect.
 */
export function usePagination<T>(items: readonly T[], filterKey: string, initialPageSize = DEFAULT_PAGE_SIZE) {
  const [pageState, setPageState] = useState({ page: 1, filterKey });
  const [pageSize, setPageSizeState] = useState(initialPageSize);

  const totalItems = items.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const requestedPage = pageState.filterKey === filterKey ? pageState.page : 1;
  const currentPage = Math.min(requestedPage, totalPages);

  const pageItems = useMemo(
    () => items.slice((currentPage - 1) * pageSize, currentPage * pageSize),
    [items, currentPage, pageSize],
  );

  const setPage = useCallback((page: number) => setPageState({ page, filterKey }), [filterKey]);

  const setPageSize = useCallback(
    (size: number) => {
      setPageSizeState(size);
      setPageState({ page: 1, filterKey });
    },
    [filterKey],
  );

  return { currentPage, totalPages, totalItems, pageSize, pageItems, setPage, setPageSize };
}
