import { cn } from '@bitrate/ui-react'
import type { LucideIcon } from 'lucide-react'
import type { ButtonHTMLAttributes } from 'react'

export type IconButtonProps = Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children'> & {
  icon: LucideIcon
  /** The accessible name and tooltip; an icon alone says nothing to a screen reader. */
  label: string
  /** `accent` is the design's tinted control (library and now-playing expand buttons). */
  tone?: 'ghost' | 'accent'
  active?: boolean
}

/** The design's square icon control (`Button/Icon Ghost`, the panel expand buttons). */
export const IconButton = ({
  icon: Icon,
  label,
  tone = 'ghost',
  active = false,
  className,
  type = 'button',
  ...props
}: IconButtonProps) => (
  <button
    aria-label={label}
    aria-pressed={active || undefined}
    className={cn(
      'inline-flex size-8 shrink-0 items-center justify-center rounded-lg transition-colors',
      'focus-visible:outline-2 focus-visible:outline-ring disabled:pointer-events-none disabled:opacity-40',
      tone === 'ghost' && 'text-muted-foreground hover:bg-surface-hover hover:text-foreground',
      tone === 'accent' && 'size-7 rounded-[7px] border border-ring bg-muted text-accent',
      active && 'text-accent',
      className,
    )}
    title={label}
    type={type}
    {...props}
  >
    <Icon aria-hidden="true" className={tone === 'accent' ? 'size-3.5' : 'size-[18px]'} />
  </button>
)
