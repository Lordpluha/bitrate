import { cn } from '@bitrate/ui-react'
import type { ReactNode } from 'react'

export type FilterChipProps = {
  active: boolean
  onClick: () => void
  children: ReactNode
}

/** The design's `Chip/Filter`: a pill that is filled while its filter applies. */
export const FilterChip = ({ active, onClick, children }: FilterChipProps) => (
  <button
    aria-pressed={active}
    className={cn(
      'h-8 rounded-full px-3.5 font-semibold text-[13px] transition-colors',
      active
        ? 'bg-primary text-primary-foreground'
        : 'border border-border text-foreground hover:bg-surface-hover',
    )}
    onClick={onClick}
    type="button"
  >
    {children}
  </button>
)
