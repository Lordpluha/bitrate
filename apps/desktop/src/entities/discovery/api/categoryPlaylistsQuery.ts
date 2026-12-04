import { queryOptions } from '@tanstack/react-query'
import { apiClient } from '@/shared/api/apiClient'
import { parseResult } from '@/shared/api/parseResult'
import { pageOf } from '@/shared/api/schemas/common'
import { playlistSchema } from '@/shared/api/schemas/playlist'

/** How many playlists a category page lists. */
const CATEGORY_PLAYLISTS_LIMIT = 30

/** A genre's public playlists, most-followed first. */
export const categoryPlaylistsQuery = (slug: string) =>
  queryOptions({
    queryKey: ['browse', 'categories', slug, 'playlists'] as const,
    queryFn: async () => {
      const result = await apiClient.GET('/api/v1/browse/categories/{slug}/playlists', {
        params: { path: { slug }, query: { page: 1, limit: CATEGORY_PLAYLISTS_LIMIT } },
      })
      return parseResult(result, pageOf(playlistSchema)).data
    },
  })
