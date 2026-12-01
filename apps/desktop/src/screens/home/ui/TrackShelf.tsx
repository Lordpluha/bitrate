import { selectCurrentTrack } from '@/entities/player/model/selectors'
import { usePlayerStore } from '@/entities/player/model/usePlayerStore'
import { usePlayCollection } from '@/features/play-collection/usePlayCollection'
import type { Track } from '@/shared/api/schemas/catalog'
import { CardGrid } from '@/shared/ui/content/CardGrid'
import { SectionHeader } from '@/shared/ui/content/SectionHeader'
import { TrackCard } from './TrackCard'

export type TrackShelfProps = {
  /** The feed section's id; with `home:` it names the playback context. */
  id: string
  title: string
  tracks: readonly Track[]
}

/** A Home shelf of tracks; playing one queues the rest of the shelf after it. */
export const TrackShelf = ({ id, title, tracks }: TrackShelfProps) => {
  const player = usePlayCollection({
    context: { kind: 'other', id: `home:${id}`, name: title },
    tracks,
  })
  const currentTrackId = usePlayerStore((state) => selectCurrentTrack(state)?.id ?? null)

  return (
    <section className="flex flex-col gap-4">
      <SectionHeader title={title} />
      <CardGrid singleRow>
        {tracks.map((track, index) => (
          <TrackCard
            key={track.id}
            onPlay={() => void player.playFrom(index)}
            playing={player.isCurrent && currentTrackId === track.id}
            track={track}
          />
        ))}
      </CardGrid>
    </section>
  )
}
