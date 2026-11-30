import { queryOptions } from '@tanstack/react-query'
import { z } from 'zod'
import { apiClient } from '@/shared/api/apiClient'
import { parseResult } from '@/shared/api/parseResult'
import { pageOf } from '@/shared/api/schemas/common'

/** How many recent searches the empty search screen offers. */
const RECENT_SEARCHES_LIMIT = 10

const searchHistoryEntrySchema = z.object({
  id: z.string(),
  query: z.string(),
  searchedAt: z.string(),
})

export type SearchHistoryEntry = z.infer<typeof searchHistoryEntrySchema>

/** The listener's recent searches, newest first. */
export const searchHistoryQuery = queryOptions({
  queryKey: ['search', 'history'] as const,
  queryFn: async () => {
    const result = await apiClient.GET('/api/v1/search/history', {
      params: { query: { page: 1, limit: RECENT_SEARCHES_LIMIT } },
    })
    return parseResult(result, pageOf(searchHistoryEntrySchema)).data
  },
})
