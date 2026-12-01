import { cn } from '@bitrate/ui-react'
import { Heart } from 'lucide-react'

export type LikedCoverProps = {
  className?: string
  /** Heart size in pixels. */
  iconSize?: number
}

/** The design's `Media/Liked Cover`: the brand gradient with a white heart. */
export const LikedCover = ({ className, iconSize = 20 }: LikedCoverProps) => (
  <div
    aria-hidden="true"
    className={cn(
      'flex shrink-0 items-center justify-center bg-linear-to-br from-gradient-brand-from to-gradient-brand-to text-white',
      className,
    )}
  >
    <Heart fill="currentColor" style={{ width: iconSize, height: iconSize }} />
  </div>
)
