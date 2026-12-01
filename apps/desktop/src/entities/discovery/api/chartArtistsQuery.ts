import { queryOptions } from '@tanstack/react-query'
import { apiClient } from '@/shared/api/apiClient'
import { parseResult } from '@/shared/api/parseResult'
import { artistSchema } from '@/shared/api/schemas/catalog'
import { pageOf } from '@/shared/api/schemas/common'
import type { ChartScope } from './chartTracksQuery'

/** How many artists the chart lists. */
const CHART_SIZE = 50

/** Artists ranked by distinct listeners. */
export const chartArtistsQuery = (scope: ChartScope) =>
  queryOptions({
    queryKey: ['charts', 'artists', scope] as const,
    queryFn: async () => {
      const result = await apiClient.GET('/api/v1/charts/artists', {
        params: { query: { scope, page: 1, limit: CHART_SIZE } },
      })
      return parseResult(result, pageOf(artistSchema)).data
    },
  })
