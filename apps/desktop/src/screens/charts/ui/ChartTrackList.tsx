import { cn } from '@bitrate/ui-react'
import { AudioLines } from 'lucide-react'
import { ArtistName } from '@/entities/artist/ui/ArtistName'
import { selectCurrentTrack } from '@/entities/player/model/selectors'
import { usePlayerStore } from '@/entities/player/model/usePlayerStore'
import { usePlayCollection } from '@/features/play-collection/usePlayCollection'
import type { Track } from '@/shared/api/schemas/catalog'
import { useFormatNumber } from '@/shared/i18n/useFormatNumber'
import { useT } from '@/shared/i18n/useT'
import { formatDuration } from '@/shared/lib/formatDuration'
import { mediaUrl } from '@/shared/lib/mediaUrl'
import { Cover } from '@/shared/ui/Cover'
import { ChartRank } from './ChartRank'

export type ChartTrackListProps = {
  /** `global` or `viral`; it names the playback context. */
  scope: string
  title: string
  tracks: readonly Track[]
}

/** A ranked track chart; a row plays the chart from that place on. */
export const ChartTrackList = ({ scope, title, tracks }: ChartTrackListProps) => {
  const t = useT()
  const formatCompact = useFormatNumber('compact')
  const player = usePlayCollection({
    context: { kind: 'other', id: `charts:${scope}`, name: title },
    tracks,
  })
  const currentTrackId = usePlayerStore((state) => selectCurrentTrack(state)?.id ?? null)

  return (
    <ol className="flex flex-col">
      {tracks.map((track, index) => {
        const playing = player.isCurrent && track.id === currentTrackId
        return (
          <li
            className="flex h-14 items-center gap-4 rounded-lg px-2 transition-colors hover:bg-surface-hover"
            key={track.id}
          >
            {playing ? (
              <AudioLines className="w-8 shrink-0 text-primary" />
            ) : (
              <ChartRank rank={index + 1} />
            )}
            <button
              aria-current={playing || undefined}
              aria-label={`${t('content.play')} ${track.title}`}
              className="flex min-w-0 flex-1 items-center gap-3 text-left"
              onClick={() => void player.playFrom(index)}
              type="button"
            >
              <Cover className="size-10" src={mediaUrl(track.cover, 'tracks/covers')} />
              <span
                className={cn(
                  'truncate font-semibold text-sm',
                  playing ? 'text-primary' : 'text-foreground',
                )}
              >
                {track.title}
              </span>
            </button>
            <ArtistName
              artist={track.artist}
              artistId={track.artistId}
              className="w-40 truncate text-muted-foreground text-xs"
            />
            {track.plays !== undefined && (
              <span className="w-28 text-right text-muted-foreground text-xs">
                {t('content.charts.plays', { count: formatCompact(track.plays) })}
              </span>
            )}
            <span className="w-10 text-right text-muted-foreground text-xs tabular-nums">
              {formatDuration(track.duration)}
            </span>
          </li>
        )
      })}
    </ol>
  )
}
