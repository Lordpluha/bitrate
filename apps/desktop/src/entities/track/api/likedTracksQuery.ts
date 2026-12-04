import { queryOptions } from '@tanstack/react-query'
import { apiClient } from '@/shared/api/apiClient'
import { ALL_PAGES_LIMIT, fetchAllPages } from '@/shared/api/fetchAllPages'
import { parseResult } from '@/shared/api/parseResult'
import { trackSchema } from '@/shared/api/schemas/catalog'
import { pageOf } from '@/shared/api/schemas/common'

/**
 * Every liked track, newest first. The same list answers "is this track liked" for every heart
 * in the app — the API has no per-track flag.
 */
export const likedTracksQuery = queryOptions({
  queryKey: ['tracks', 'liked'] as const,
  queryFn: () =>
    fetchAllPages(async (page) =>
      parseResult(
        await apiClient.GET('/api/v1/tracks/liked', {
          params: { query: { page, limit: ALL_PAGES_LIMIT } },
        }),
        pageOf(trackSchema),
      ),
    ),
})
