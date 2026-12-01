import { queryOptions } from '@tanstack/react-query'
import { apiClient } from '@/shared/api/apiClient'
import { ALL_PAGES_LIMIT, fetchAllPages } from '@/shared/api/fetchAllPages'
import { parseResult } from '@/shared/api/parseResult'
import { artistSchema } from '@/shared/api/schemas/catalog'
import { pageOf } from '@/shared/api/schemas/common'

/**
 * Every artist the listener follows. The API has no per-artist "is following" flag, so the
 * whole list is the source for follow buttons and the library's Artists tab.
 */
export const followedArtistsQuery = queryOptions({
  queryKey: ['artists', 'followed'] as const,
  queryFn: () =>
    fetchAllPages(async (page) =>
      parseResult(
        await apiClient.GET('/api/v1/users/me/following/artists', {
          params: { query: { page, limit: ALL_PAGES_LIMIT } },
        }),
        pageOf(artistSchema),
      ),
    ),
})
