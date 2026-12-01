import { queryOptions } from '@tanstack/react-query'
import { z } from 'zod'
import { apiClient } from '@/shared/api/apiClient'
import { parseResult } from '@/shared/api/parseResult'

/** The API answers at most this many track ids per request. */
const MAX_TRACK_IDS = 100

const albumsByTracksSchema = z.object({
  data: z.array(
    z.object({
      trackId: z.string(),
      album: z.object({ id: z.string(), title: z.string() }).nullable(),
    }),
  ),
})

export type TrackAlbum = { id: string; title: string }

/** The album of each track, for the Album column of playlists and Liked Songs. */
export const albumsByTracksQuery = (trackIds: readonly string[]) =>
  queryOptions({
    queryKey: ['albums', 'by-tracks', [...trackIds].sort().join(',')] as const,
    queryFn: async () => {
      const result = await apiClient.GET('/api/v1/albums/by-tracks', {
        params: { query: { trackIds: trackIds.slice(0, MAX_TRACK_IDS).join(',') } },
      })
      const { data } = parseResult(result, albumsByTracksSchema)
      return new Map<string, TrackAlbum>(
        data.flatMap(({ trackId, album }) => (album ? [[trackId, album] as const] : [])),
      )
    },
    enabled: trackIds.length > 0,
    staleTime: 10 * 60_000,
  })
