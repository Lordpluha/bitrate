import type { QueryClient } from '@tanstack/react-query'
import { artistQuery } from '@/entities/artist/api/artistQuery'
import type { Track } from '@/shared/api/schemas/catalog'
import type { ArtistRef } from '@/shared/api/schemas/common'

/**
 * The artists of tracks whose payload carries only `artistId` (liked songs, albums, playlists),
 * each fetched once through the shared artist cache. An artist that fails to load is left out;
 * the track then plays with an empty credit rather than not at all.
 */
export const resolveTrackArtists = async (
  queryClient: QueryClient,
  tracks: readonly Track[],
): Promise<Map<string, ArtistRef>> => {
  const missing = [
    ...new Set(tracks.filter((track) => !track.artist).map(({ artistId }) => artistId)),
  ]
  const entries = await Promise.all(
    missing.map(async (id) => {
      const artist = await queryClient.ensureQueryData(artistQuery(id)).catch(() => null)
      return artist ? ([id, artist] as const) : null
    }),
  )
  return new Map(entries.filter((entry) => entry !== null))
}
