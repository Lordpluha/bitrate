import type { PlayerArtist, PlayerTrack } from '@/entities/player/model/types'
import type { ArtistRef } from '@/shared/api/schemas/common'
import type { Track } from '@/shared/api/schemas/catalog'
import { mediaUrl } from '@/shared/lib/mediaUrl'

/** The artist credit for a track: the one the API embedded, else the one looked up by id. */
const creditFor = (track: Track, artists: ReadonlyMap<string, ArtistRef>): PlayerArtist[] => {
  const artist = track.artist ?? artists.get(track.artistId)
  return artist
    ? [{ id: artist.id, name: artist.username, username: artist.username }]
    : [{ id: track.artistId, name: '', username: null }]
}

/** A queue entry for an API track. `albumCover` stands in when the track has no cover of its own. */
export const toPlayerTrack = (
  track: Track,
  artists: ReadonlyMap<string, ArtistRef> = new Map(),
  albumCover?: string | null,
): PlayerTrack => ({
  id: track.id,
  title: track.title,
  artists: creditFor(track, artists),
  coverUrl: mediaUrl(track.cover, 'tracks/covers') ?? mediaUrl(albumCover, 'albums/covers'),
  duration: track.duration ?? 0,
  albumId: null,
})
