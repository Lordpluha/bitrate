import { queryOptions } from '@tanstack/react-query'
import { z } from 'zod'
import { apiClient } from '@/shared/api/apiClient'
import { parseResult } from '@/shared/api/parseResult'
import { trackSchema } from '@/shared/api/schemas/catalog'

/** How many popular tracks the artist page lists. */
const TOP_TRACKS_LIMIT = 10

/** An artist's most played tracks, each with its artist embedded. */
export const artistTopTracksQuery = (artistId: string) =>
  queryOptions({
    queryKey: ['artists', 'top-tracks', artistId] as const,
    queryFn: async () => {
      const result = await apiClient.GET('/api/v1/artists/{id}/top-tracks', {
        params: { path: { id: artistId }, query: { limit: TOP_TRACKS_LIMIT } },
      })
      return parseResult(result, z.array(trackSchema))
    },
  })
