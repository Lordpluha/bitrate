import { queryOptions } from '@tanstack/react-query'
import { apiClient } from '@/shared/api/apiClient'
import { parseResult } from '@/shared/api/parseResult'
import { pageOf } from '@/shared/api/schemas/common'
import { playlistSchema } from '@/shared/api/schemas/playlist'

/** How many playlists the artist page shows under "Featuring". */
const FEATURING_LIMIT = 12

/** Public playlists the artist appears on. */
export const artistFeaturingQuery = (artistId: string) =>
  queryOptions({
    queryKey: ['artists', 'featuring', artistId] as const,
    queryFn: async () => {
      const result = await apiClient.GET('/api/v1/artists/{id}/playlists', {
        params: { path: { id: artistId }, query: { page: 1, limit: FEATURING_LIMIT } },
      })
      return parseResult(result, pageOf(playlistSchema)).data
    },
  })
