import { useQuery } from '@tanstack/react-query'
import { type TrackAlbum, albumsByTracksQuery } from '@/entities/album/api/albumsByTracksQuery'
import { selectCurrentTrack } from '@/entities/player/model/selectors'
import { usePlayerStore } from '@/entities/player/model/usePlayerStore'
import type { usePlayCollection } from '@/features/play-collection/usePlayCollection'
import type { Track } from '@/shared/api/schemas/catalog'
import { TrackRow } from './TrackRow'
import { TrackTableHeader } from './TrackTableHeader'

export type TrackTableProps = {
  tracks: readonly Track[]
  /** The collection's player controls, from `usePlayCollection` on the same tracks. */
  player: ReturnType<typeof usePlayCollection>
  /**
   * The Album column: one album for every row (an album page), or `'lookup'` to find each
   * track's album (playlists, Liked Songs). Without it the column is left out.
   */
  album?: TrackAlbum | 'lookup'
  fallbackCover?: string | null
}

/** A collection's tracks as the design's track table — a real table, for screen readers. */
export const TrackTable = ({ tracks, player, album, fallbackCover }: TrackTableProps) => {
  const currentTrackId = usePlayerStore((state) => selectCurrentTrack(state)?.id ?? null)
  const lookup = useQuery({
    ...albumsByTracksQuery(tracks.map(({ id }) => id)),
    enabled: album === 'lookup' && tracks.length > 0,
  })
  const showAlbum = album !== undefined
  const albumOf = (trackId: string) =>
    album === 'lookup' ? (lookup.data?.get(trackId) ?? null) : (album ?? null)

  return (
    <table className="w-full table-fixed border-separate border-spacing-0">
      <TrackTableHeader showAlbum={showAlbum} />
      <tbody>
        {tracks.map((track, index) => (
          <TrackRow
            album={albumOf(track.id)}
            fallbackCover={fallbackCover}
            key={track.id}
            onPlay={() => void player.playFrom(index)}
            playing={player.isCurrent && currentTrackId === track.id}
            position={index + 1}
            showAlbum={showAlbum}
            track={track}
          />
        ))}
      </tbody>
    </table>
  )
}
