import { queryOptions } from '@tanstack/react-query'
import { apiClient } from '@/shared/api/apiClient'
import { ALL_PAGES_LIMIT, fetchAllPages } from '@/shared/api/fetchAllPages'
import { parseResult } from '@/shared/api/parseResult'
import { albumSchema } from '@/shared/api/schemas/catalog'
import { pageOf } from '@/shared/api/schemas/common'

/** Every saved album — the library's Albums tab and every album's save button. */
export const likedAlbumsQuery = queryOptions({
  queryKey: ['albums', 'liked'] as const,
  queryFn: () =>
    fetchAllPages(async (page) =>
      parseResult(
        await apiClient.GET('/api/v1/albums/liked', {
          params: { query: { page, limit: ALL_PAGES_LIMIT } },
        }),
        pageOf(albumSchema),
      ),
    ),
})
