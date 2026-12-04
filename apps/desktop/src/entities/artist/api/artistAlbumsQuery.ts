import { queryOptions } from '@tanstack/react-query'
import { apiClient } from '@/shared/api/apiClient'
import { ALL_PAGES_LIMIT, fetchAllPages } from '@/shared/api/fetchAllPages'
import { parseResult } from '@/shared/api/parseResult'
import { albumSchema } from '@/shared/api/schemas/catalog'
import { pageOf } from '@/shared/api/schemas/common'

/** The discography — every album, single and EP with its tracks — newest first. */
export const artistAlbumsQuery = (artistId: string) =>
  queryOptions({
    queryKey: ['artists', 'albums', artistId] as const,
    queryFn: async () => {
      const albums = await fetchAllPages(async (page) =>
        parseResult(
          await apiClient.GET('/api/v1/albums', {
            params: { query: { artistId, page, limit: ALL_PAGES_LIMIT } },
          }),
          pageOf(albumSchema),
        ),
      )
      return albums.sort((a, b) => (b.releaseDate ?? '').localeCompare(a.releaseDate ?? ''))
    },
  })
