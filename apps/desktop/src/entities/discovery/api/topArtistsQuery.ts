import { queryOptions } from '@tanstack/react-query'
import { apiClient } from '@/shared/api/apiClient'
import { parseResult } from '@/shared/api/parseResult'
import { artistSchema } from '@/shared/api/schemas/catalog'
import { pageOf } from '@/shared/api/schemas/common'
import { STATS_LIMIT, type StatsRange } from './topTracksQuery'

/** The listener's own most played artists over a window, with play counts. */
export const topArtistsQuery = (range: StatsRange) =>
  queryOptions({
    queryKey: ['stats', 'artists', range] as const,
    queryFn: async () => {
      const result = await apiClient.GET('/api/v1/me/top/artists', {
        params: { query: { range, page: 1, limit: STATS_LIMIT } },
      })
      return parseResult(result, pageOf(artistSchema)).data
    },
  })
