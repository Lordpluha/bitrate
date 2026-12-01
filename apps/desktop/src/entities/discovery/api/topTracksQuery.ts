import { queryOptions } from '@tanstack/react-query'
import { apiClient } from '@/shared/api/apiClient'
import { parseResult } from '@/shared/api/parseResult'
import { trackSchema } from '@/shared/api/schemas/catalog'
import { pageOf } from '@/shared/api/schemas/common'

/** The listening window: 4 weeks, 6 months, or all time. */
export type StatsRange = 'short' | 'medium' | 'long'

/** How many entries each stats list shows. */
export const STATS_LIMIT = 20

/** The listener's own most played tracks over a window, with play counts. */
export const topTracksQuery = (range: StatsRange) =>
  queryOptions({
    queryKey: ['stats', 'tracks', range] as const,
    queryFn: async () => {
      const result = await apiClient.GET('/api/v1/me/top/tracks', {
        params: { query: { range, page: 1, limit: STATS_LIMIT } },
      })
      return parseResult(result, pageOf(trackSchema)).data
    },
  })
