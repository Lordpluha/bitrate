import { queryOptions } from '@tanstack/react-query'
import { apiClient } from '@/shared/api/apiClient'
import { parseResult } from '@/shared/api/parseResult'
import { artistSchema } from '@/shared/api/schemas/catalog'
import { ARTIST_STALE_TIME } from './artistQuery'

/** An artist by username, for the artist page (404 when there is none). */
export const artistByUsernameQuery = (username: string) =>
  queryOptions({
    queryKey: ['artists', 'by-username', username] as const,
    queryFn: async () => {
      const result = await apiClient.GET('/api/v1/artists/username/{username}', {
        params: { path: { username } },
      })
      return parseResult(result, artistSchema)
    },
    staleTime: ARTIST_STALE_TIME,
  })
