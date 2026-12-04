import { queryOptions } from '@tanstack/react-query'
import { apiClient } from '@/shared/api/apiClient'
import { orNotFound } from '@/shared/api/orNotFound'
import { parseResult } from '@/shared/api/parseResult'
import { artistSchema } from '@/shared/api/schemas/catalog'
import { ARTIST_STALE_TIME } from './artistQuery'

/** An artist by username, for the artist page; a 404 or a `null` body both mean "not found". */
export const artistByUsernameQuery = (username: string) =>
  queryOptions({
    queryKey: ['artists', 'by-username', username] as const,
    queryFn: async () => {
      const result = await apiClient.GET('/api/v1/artists/username/{username}', {
        params: { path: { username } },
      })
      return orNotFound(parseResult(result, artistSchema.nullable()))
    },
    staleTime: ARTIST_STALE_TIME,
  })
