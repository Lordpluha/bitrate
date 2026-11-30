import { useQuery } from '@tanstack/react-query'
import { type TrackAlbum, albumsByTracksQuery } from '@/entities/album/api/albumsByTracksQuery'
import { selectCurrentTrack } from '@/entities/player/model/selectors'
import { usePlayerStore } from '@/entities/player/model/usePlayerStore'
import type { Track } from '@/shared/api/schemas/catalog'
import type { usePlayCollection } from '@/features/play-collection/usePlayCollection'
import { TrackRow } from './TrackRow'
import { TrackTableHeader } from './TrackTableHeader'

export type TrackTableProps = {
  tracks: readonly Track[]
  /** The collection's player controls, from `usePlayCollection` on the same tracks. */
  player: ReturnType<typeof usePlayCollection>
  /**
   * The Album column: one album for every row (an album page shows none), or `'lookup'` to
   * find each track's album (playlists, Liked Songs).
   */
  album?: TrackAlbum | 'lookup'
  fallbackCover?: string | null
}

/** A collection's tracks as the design's track table. */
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
    <div className="flex flex-col" role="table">
      <TrackTableHeader showAlbum={showAlbum} />
      <div className="mt-2 flex flex-col" role="rowgroup">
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
      </div>
    </div>
  )
}
