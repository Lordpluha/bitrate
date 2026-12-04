import { cn } from '@bitrate/ui-react'
import { Music } from 'lucide-react'
import { useState } from 'react'

export type CoverProps = {
  /** A displayable URL (see `mediaUrl`), or `null` for the placeholder. */
  src: string | null
  className?: string
  /** Round, for artists and people. */
  round?: boolean
}

/**
 * Artwork with the design's `Media/Cover Empty` placeholder when there is none or it fails to
 * load. Decorative: the title next to it names the item.
 */
export const Cover = ({ src, className, round = false }: CoverProps) => {
  const [failed, setFailed] = useState<string | null>(null)
  const showImage = src !== null && failed !== src

  return (
    <div
      className={cn(
        'relative shrink-0 overflow-hidden bg-surface',
        round ? 'rounded-full' : 'rounded-md',
        className,
      )}
    >
      {showImage ? (
        <img
          alt=""
          className="size-full object-cover"
          decoding="async"
          loading="lazy"
          onError={() => setFailed(src)}
          src={src}
        />
      ) : (
        <div className="flex size-full items-center justify-center text-muted-foreground">
          <Music aria-hidden="true" className="size-2/5" />
        </div>
      )}
    </div>
  )
}
