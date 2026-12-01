import { keepPreviousData, queryOptions } from '@tanstack/react-query'
import { apiClient } from '@/shared/api/apiClient'
import { parseResult } from '@/shared/api/parseResult'
import { type SearchType, searchResponseSchema } from '@/shared/api/schemas/search'

export type SearchInput = {
  query: string
  /** Narrow to one kind; all four when omitted. */
  type?: SearchType
  limit?: number
}

/** Results per kind for the overview; a single-kind tab asks for more. */
const OVERVIEW_LIMIT = 6

/** Search across the catalog. Keeps the previous results on screen while the next arrive. */
export const searchQuery = ({ query, type, limit = OVERVIEW_LIMIT }: SearchInput) =>
  queryOptions({
    queryKey: ['search', query, type ?? 'all', limit] as const,
    queryFn: async () => {
      const result = await apiClient.GET('/api/v1/search', {
        params: { query: { q: query, types: type ? [type] : undefined, limit, page: 1 } },
      })
      return parseResult(result, searchResponseSchema)
    },
    enabled: query.trim().length > 0,
    placeholderData: keepPreviousData,
  })
