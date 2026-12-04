import { cn } from '@bitrate/ui-react'
import { AudioLines, Play } from 'lucide-react'
import { ArtistName } from '@/entities/artist/ui/ArtistName'
import type { Track } from '@/shared/api/schemas/catalog'
import { useT } from '@/shared/i18n/useT'
import { mediaUrl } from '@/shared/lib/mediaUrl'
import { Cover } from '@/shared/ui/Cover'

export type TrackCardProps = {
  track: Track
  playing: boolean
  onPlay: () => void
}

/**
 * A track on a Home shelf, drawn like the design's cards. The artwork and title play it; the
 * artist links to their page, so the two are separate controls rather than one nested link.
 */
export const TrackCard = ({ track, playing, onPlay }: TrackCardProps) => {
  const t = useT()

  return (
    <div className="group flex min-w-0 flex-col gap-3 rounded-[14px] border border-border bg-card p-3.5 transition-colors hover:bg-surface-hover">
      <button
        aria-label={`${t('content.play')} ${track.title}`}
        className="relative flex flex-col gap-3 text-left"
        onClick={onPlay}
        type="button"
      >
        <Cover
          className="aspect-square w-full rounded-[9px]"
          src={mediaUrl(track.cover, 'tracks/covers')}
        />
        <span
          aria-hidden="true"
          className={cn(
            'absolute right-2 bottom-2 flex size-10 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-lg transition-opacity',
            playing
              ? 'opacity-100'
              : 'opacity-0 group-focus-within:opacity-100 group-hover:opacity-100',
          )}
        >
          {playing ? (
            <AudioLines className="size-4" />
          ) : (
            <Play className="size-4" fill="currentColor" />
          )}
        </span>
        <span
          className={cn(
            'truncate font-semibold text-[13px]',
            playing ? 'text-primary' : 'text-foreground',
          )}
        >
          {track.title}
        </span>
      </button>
      <ArtistName
        artist={track.artist}
        artistId={track.artistId}
        className="-mt-[9px] truncate text-[11px] text-muted-foreground"
      />
    </div>
  )
}
