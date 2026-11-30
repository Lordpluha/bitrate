import { cn } from '@bitrate/ui-react'
import { AudioLines, Play } from 'lucide-react'
import type { KeyboardEvent } from 'react'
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

/** The design's `Track Row/Default` and `Track Row/Playing`. Double-click or Enter plays it. */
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
  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'Enter' && event.target === event.currentTarget) onPlay()
  }

  return (
    <div
      aria-current={playing || undefined}
      className={cn(
        'group flex h-[68px] items-center rounded-lg py-1.5 transition-colors focus-visible:outline-2 focus-visible:outline-ring',
        playing ? 'bg-muted' : 'hover:bg-surface-hover',
      )}
      onDoubleClick={onPlay}
      onKeyDown={onKeyDown}
      role="row"
      tabIndex={0}
    >
      <span className="flex w-[42px] items-center justify-center" role="cell">
        {playing ? (
          <AudioLines aria-label={t('content.table.playing')} className="size-4 text-primary" />
        ) : (
          <>
            <span className="font-semibold text-[13px] text-text-subdued group-hover:hidden">
              {position}
            </span>
            <button
              aria-label={`${t('content.play')} ${track.title}`}
              className="hidden text-foreground group-hover:inline-flex"
              onClick={onPlay}
              type="button"
            >
              <Play aria-hidden="true" className="size-4" fill="currentColor" />
            </button>
          </>
        )}
      </span>
      <span className="flex min-w-0 flex-1 items-center gap-3" role="cell">
        <Cover className="size-[46px]" src={cover} />
        <span className="flex min-w-0 flex-col gap-0.5">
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
        </span>
      </span>
      {showAlbum && (
        <span className="w-[260px] truncate pr-4 text-[13px] text-muted-foreground" role="cell">
          {album && (
            <AppLink
              className="hover:text-foreground hover:underline"
              href={ROUTES.album(album.id)}
            >
              {album.title}
            </AppLink>
          )}
        </span>
      )}
      <span className="flex w-[90px] items-center justify-end gap-3.5 pr-3" role="cell">
        <LikeTrackButton
          className="opacity-0 group-hover:opacity-100 aria-pressed:opacity-100"
          size={16}
          trackId={track.id}
        />
        <span className="text-muted-foreground text-xs tabular-nums">
          {formatDuration(track.duration)}
        </span>
      </span>
    </div>
  )
}
