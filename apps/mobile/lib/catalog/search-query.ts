import type { ApiSchemas } from '@bitrate/contracts'
import { queryOptions } from '@tanstack/react-query'

import { fetchSearch } from './fetch-search'
import { catalogKeys } from './query-keys'
import type { SearchFilter } from './search-filter'

export type SearchResult = ApiSchemas['SearchResultEntity']

/** Search for a trimmed, non-empty query; `all` asks for every result type. */
export const searchQuery = (query: string, filter: SearchFilter) =>
  queryOptions({
    queryKey: catalogKeys.search(query, filter),
    enabled: query.length > 0,
    queryFn: ({ signal }) => fetchSearch({ query, filter, signal }),
    staleTime: 30 * 1000,
  })
