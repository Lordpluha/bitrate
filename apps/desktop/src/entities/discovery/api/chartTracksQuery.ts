import { queryOptions } from '@tanstack/react-query'
import { apiClient } from '@/shared/api/apiClient'
import { parseResult } from '@/shared/api/parseResult'
import { trackSchema } from '@/shared/api/schemas/catalog'
import { pageOf } from '@/shared/api/schemas/common'

/** Which chart: the last 28 days everywhere, or what is rising this week. */
export type ChartScope = 'global' | 'viral'

/** How many places a chart lists. */
const CHART_SIZE = 50

/** The most played tracks of a chart, artists embedded, with their play counts. */
export const chartTracksQuery = (scope: ChartScope) =>
  queryOptions({
    queryKey: ['charts', 'tracks', scope] as const,
    queryFn: async () => {
      const result = await apiClient.GET('/api/v1/charts/tracks', {
        params: { query: { scope, page: 1, limit: CHART_SIZE } },
      })
      return parseResult(result, pageOf(trackSchema)).data
    },
  })
