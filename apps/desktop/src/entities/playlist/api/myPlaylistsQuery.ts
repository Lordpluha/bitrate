import { queryOptions } from '@tanstack/react-query'
import { apiClient } from '@/shared/api/apiClient'
import { ALL_PAGES_LIMIT, fetchAllPages } from '@/shared/api/fetchAllPages'
import { parseResult } from '@/shared/api/parseResult'
import { pageOf } from '@/shared/api/schemas/common'
import { playlistSchema } from '@/shared/api/schemas/playlist'

/** The listener's own playlists, most recently changed first — the sidebar library. */
export const myPlaylistsQuery = queryOptions({
  queryKey: ['playlists', 'mine'] as const,
  queryFn: () =>
    fetchAllPages(async (page) =>
      parseResult(
        await apiClient.GET('/api/v1/playlists/me', {
          params: { query: { page, limit: ALL_PAGES_LIMIT } },
        }),
        pageOf(playlistSchema),
      ),
    ),
})
