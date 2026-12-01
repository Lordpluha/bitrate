import { cn } from '@bitrate/ui-react'
import { AudioLines, Play } from 'lucide-react'
import type { TrackAlbum } from '@/entities/album/api/albumsByTracksQuery'
import { ArtistName } from '@/entities/artist/ui/ArtistName'
import { LikeTrackButton } from '@/features/like-track/LikeTrackButton'
import type { Track } from '@/shared/api/schemas/catalog'
import { ROUTES } from '@/shared/config/routes'
import { useT } from '@/shared/i18n/useT'
import { formatDuration } from '@/shared/lib/formatDuration'
import { mediaUrl } from '@/shared/lib/mediaUrl'
import { AppLink } from '@/shared/ui/AppLink'
import { Cover } from '@/shared/ui/Cover'

export type TrackRowProps = {
  track: Track
  position: number
  /** The Album column's value; the column is left out when the table has none. */
  album?: TrackAlbum | null
  showAlbum: boolean
  fallbackCover?: string | null
  playing: boolean
  onPlay: () => void
}

/** Cells round at the row's ends, so the hover and playing fill reads as one rounded bar. */
const rowFill = 'first:rounded-l-lg last:rounded-r-lg'

/**
 * The design's `Track Row/Default` and `Track Row/Playing`. The number becomes a play button
 * on hover and keyboard focus; double-clicking the row plays it too.
 */
export const TrackRow = ({
  track,
  position,
  album,
  showAlbum,
  fallbackCover,
  playing,
  onPlay,
}: TrackRowProps) => {
  const t = useT()
  const cover = mediaUrl(track.cover, 'tracks/covers') ?? mediaUrl(fallbackCover, 'albums/covers')
  const cell = cn(rowFill, playing ? 'bg-muted' : 'group-hover:bg-surface-hover')

  return (
    <tr aria-current={playing || undefined} className="group h-[68px]" onDoubleClick={onPlay}>
      <td className={cn(cell, 'w-[42px] text-center')}>
        {playing ? (
          <AudioLines
            aria-label={t('content.table.playing')}
            className="mx-auto size-4 text-primary"
          />
        ) : (
          <>
            <span className="font-semibold text-[13px] text-text-subdued group-focus-within:hidden group-hover:hidden">
              {position}
            </span>
            <button
              aria-label={`${t('content.play')} ${track.title}`}
              className="sr-only text-foreground focus-visible:not-sr-only focus-visible:inline-flex group-hover:not-sr-only group-hover:inline-flex"
              onClick={onPlay}
              type="button"
            >
              <Play aria-hidden="true" className="size-4" fill="currentColor" />
            </button>
          </>
        )}
      </td>
      <td className={cell}>
        <div className="flex min-w-0 items-center gap-3">
          <Cover className="size-[46px]" src={cover} />
          <div className="flex min-w-0 flex-col gap-0.5">
            <span
              className={cn(
                'truncate font-semibold text-sm',
                playing ? 'text-primary' : 'text-foreground',
              )}
            >
              {track.title}
            </span>
            <ArtistName
              artist={track.artist}
              artistId={track.artistId}
              className="truncate text-muted-foreground text-xs"
            />
          </div>
        </div>
      </td>
      {showAlbum && (
        <td className={cn(cell, 'w-[260px] truncate pr-4 text-[13px] text-muted-foreground')}>
          {album && (
            <AppLink
              className="hover:text-foreground hover:underline"
              href={ROUTES.album(album.id)}
            >
              {album.title}
            </AppLink>
          )}
        </td>
      )}
      <td className={cn(cell, 'w-[90px] pr-3')}>
        <div className="flex items-center justify-end gap-3.5">
          <LikeTrackButton
            className="opacity-0 focus-visible:opacity-100 group-hover:opacity-100 aria-pressed:opacity-100"
            size={16}
            trackId={track.id}
          />
          <span className="text-muted-foreground text-xs tabular-nums">
            {formatDuration(track.duration)}
          </span>
        </div>
      </td>
    </tr>
  )
}
