import { queryOptions } from '@tanstack/react-query'
import { apiClient } from '@/shared/api/apiClient'
import { parseResult } from '@/shared/api/parseResult'
import { pageOf } from '@/shared/api/schemas/common'
import { playlistSchema } from '@/shared/api/schemas/playlist'

/** How many playlists a profile shows. */
const PROFILE_PLAYLISTS_LIMIT = 30

/** Another listener's public playlists, for their profile. */
export const userPlaylistsQuery = (userId: string) =>
  queryOptions({
    queryKey: ['playlists', 'by-user', userId] as const,
    queryFn: async () => {
      const result = await apiClient.GET('/api/v1/playlists', {
        params: { query: { userId, page: 1, limit: PROFILE_PLAYLISTS_LIMIT } },
      })
      return parseResult(result, pageOf(playlistSchema)).data.filter(
        (playlist) => playlist.isPublic !== false,
      )
    },
  })
