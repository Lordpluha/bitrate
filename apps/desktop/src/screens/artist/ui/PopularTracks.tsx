import { cn } from '@bitrate/ui-react'
import { AudioLines } from 'lucide-react'
import { selectCurrentTrack } from '@/entities/player/model/selectors'
import { usePlayerStore } from '@/entities/player/model/usePlayerStore'
import type { usePlayCollection } from '@/features/play-collection/usePlayCollection'
import { LikeTrackButton } from '@/features/like-track/LikeTrackButton'
import type { Track } from '@/shared/api/schemas/catalog'
import { useT } from '@/shared/i18n/useT'
import { formatDuration } from '@/shared/lib/formatDuration'
import { mediaUrl } from '@/shared/lib/mediaUrl'
import { Cover } from '@/shared/ui/Cover'

export type PopularTracksProps = {
  tracks: readonly Track[]
  player: ReturnType<typeof usePlayCollection>
  artistName: string
}

/** The design's numbered `Popular` list; a row plays the artist's top tracks from there. */
export const PopularTracks = ({ tracks, player, artistName }: PopularTracksProps) => {
  const t = useT()
  const currentTrackId = usePlayerStore((state) => selectCurrentTrack(state)?.id ?? null)

  return (
    <ol className="flex flex-col">
      {tracks.map((track, index) => {
        const playing = player.isCurrent && track.id === currentTrackId
        return (
          <li
            className="group flex h-14 items-center gap-4 rounded-lg px-2 transition-colors hover:bg-surface-hover"
            key={track.id}
          >
            <button
              aria-current={playing || undefined}
              aria-label={`${t('content.play')} ${track.title}`}
              className="flex min-w-0 flex-1 items-center gap-4 text-left"
              onClick={() => void player.playFrom(index)}
              type="button"
            >
              <span className="w-5 text-center font-display font-semibold text-foreground">
                {playing ? <AudioLines className="mx-auto size-4 text-primary" /> : index + 1}
              </span>
              <Cover className="size-10" src={mediaUrl(track.cover, 'tracks/covers')} />
              <span className="flex min-w-0 flex-col">
                <span
                  className={cn(
                    'truncate font-semibold text-sm',
                    playing ? 'text-primary' : 'text-foreground',
                  )}
                >
                  {track.title}
                </span>
                <span className="truncate text-muted-foreground text-xs">{artistName}</span>
              </span>
            </button>
            <LikeTrackButton
              className="opacity-0 focus-visible:opacity-100 group-hover:opacity-100 aria-pressed:opacity-100"
              size={16}
              trackId={track.id}
            />
            <span className="w-10 text-right text-muted-foreground text-xs tabular-nums">
              {formatDuration(track.duration)}
            </span>
          </li>
        )
      })}
    </ol>
  )
}
