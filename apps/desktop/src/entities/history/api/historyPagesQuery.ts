import { infiniteQueryOptions } from '@tanstack/react-query'
import { fetchHistoryPage } from './historyQuery'

/** The whole listening history, a page at a time as the listener scrolls. */
export const historyPagesQuery = infiniteQueryOptions({
  queryKey: ['history', 'pages'] as const,
  queryFn: ({ pageParam }) => fetchHistoryPage(pageParam),
  initialPageParam: 1,
  getNextPageParam: (last) => (last.page * last.limit < last.total ? last.page + 1 : undefined),
})
