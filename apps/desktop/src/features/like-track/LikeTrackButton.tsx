import { cn } from '@bitrate/ui-react'
import { Heart } from 'lucide-react'
import { useTrackLike } from '@/entities/track/api/useTrackLike'
import { useT } from '@/shared/i18n/useT'

export type LikeTrackButtonProps = {
  trackId: string
  /** Heart size in pixels; the design uses 18 in rows and the player, 22 in Now Playing. */
  size?: number
  className?: string
}

/** The heart: saves a track to Liked Songs or removes it. */
export const LikeTrackButton = ({ trackId, size = 18, className }: LikeTrackButtonProps) => {
  const t = useT()
  const { isLiked, toggle, isPending } = useTrackLike(trackId)
  const label = isLiked ? t('shell.unlike') : t('shell.like')

  return (
    <button
      aria-label={label}
      aria-pressed={isLiked}
      className={cn(
        'inline-flex shrink-0 items-center justify-center rounded-md text-accent transition-transform',
        'hover:scale-110 focus-visible:outline-2 focus-visible:outline-ring disabled:opacity-60',
        className,
      )}
      disabled={isPending}
      onClick={toggle}
      title={label}
      type="button"
    >
      <Heart
        aria-hidden="true"
        fill={isLiked ? 'currentColor' : 'none'}
        style={{ width: size, height: size }}
      />
    </button>
  )
}
