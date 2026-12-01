import { cn } from '@bitrate/ui-react'
import { AudioLines, Play, X } from 'lucide-react'
import type { PlayerTrack } from '@/entities/player/model/types'
import { ArtistCredit } from '@/entities/player/ui/ArtistCredit'
import { useT } from '@/shared/i18n/useT'
import { formatDuration } from '@/shared/lib/formatDuration'
import { Cover } from '@/shared/ui/Cover'

export type QueueTrackRowProps = {
  track: PlayerTrack
  /** The row's number in its list; the playing row shows the equaliser instead. */
  position: number
  playing?: boolean
  onPlay?: () => void
  onRemove?: () => void
}

const cellFill = 'first:rounded-l-lg last:rounded-r-lg'

/** A queued track: number or play control, artwork, title and artists, length, remove. */
export const QueueTrackRow = ({
  track,
  position,
  playing = false,
  onPlay,
  onRemove,
}: QueueTrackRowProps) => {
  const t = useT()
  const cell = cn(cellFill, playing ? 'bg-muted' : 'group-hover:bg-surface-hover')

  return (
    <tr aria-current={playing || undefined} className="group h-[60px]" onDoubleClick={onPlay}>
      <td className={cn(cell, 'w-[42px] text-center')}>
        {playing ? (
          <AudioLines
            aria-label={t('content.table.playing')}
            className="mx-auto size-4 text-primary"
          />
        ) : (
          <>
            <span
              className={cn(
                'text-[13px] text-text-subdued',
                onPlay && 'group-focus-within:hidden group-hover:hidden',
              )}
            >
              {position}
            </span>
            {onPlay && (
              <button
                aria-label={`${t('content.play')} ${track.title}`}
                className="sr-only text-foreground focus-visible:not-sr-only focus-visible:inline-flex group-hover:not-sr-only group-hover:inline-flex"
                onClick={onPlay}
                type="button"
              >
                <Play aria-hidden="true" className="size-4" fill="currentColor" />
              </button>
            )}
          </>
        )}
      </td>
      <td className={cell}>
        <div className="flex min-w-0 items-center gap-3">
          <Cover className="size-10" src={track.coverUrl} />
          <div className="flex min-w-0 flex-col">
            <span
              className={cn(
                'truncate font-semibold text-sm',
                playing ? 'text-primary' : 'text-foreground',
              )}
            >
              {track.title}
            </span>
            <ArtistCredit
              artists={track.artists}
              className="truncate text-muted-foreground text-xs"
            />
          </div>
        </div>
      </td>
      <td className={cn(cell, 'w-[100px] pr-3')}>
        <div className="flex items-center justify-end gap-3">
          {onRemove && (
            <button
              aria-label={t('library.queue.remove', { title: track.title })}
              className="text-muted-foreground opacity-0 hover:text-foreground focus-visible:opacity-100 group-hover:opacity-100"
              onClick={onRemove}
              type="button"
            >
              <X aria-hidden="true" className="size-4" />
            </button>
          )}
          <span className="text-muted-foreground text-xs tabular-nums">
            {formatDuration(track.duration)}
          </span>
        </div>
      </td>
    </tr>
  )
}
