import { cn } from '@bitrate/ui-react'
import { Pause, Play } from 'lucide-react'

export type PlayButtonProps = {
  playing: boolean
  onClick: () => void
  playLabel: string
  pauseLabel: string
  /** `lg` is the action bar's 56 px button, `sm` the 40 px one on cards. */
  size?: 'lg' | 'sm'
  className?: string
  disabled?: boolean
}

/** The design's `Button/Play`: the primary circle that plays or pauses a collection. */
export const PlayButton = ({
  playing,
  onClick,
  playLabel,
  pauseLabel,
  size = 'lg',
  className,
  disabled = false,
}: PlayButtonProps) => {
  const Icon = playing ? Pause : Play
  const label = playing ? pauseLabel : playLabel

  return (
    <button
      aria-label={label}
      className={cn(
        'inline-flex shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground transition-transform',
        'hover:scale-105 hover:bg-primary-hover focus-visible:outline-2 focus-visible:outline-ring disabled:opacity-50',
        size === 'lg' ? 'size-14' : 'size-10',
        className,
      )}
      disabled={disabled}
      onClick={onClick}
      title={label}
      type="button"
    >
      <Icon
        aria-hidden="true"
        className={size === 'lg' ? 'size-6' : 'size-4'}
        fill="currentColor"
      />
    </button>
  )
}
