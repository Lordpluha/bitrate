import { cn } from '@bitrate/ui-react'
import type { ReactNode } from 'react'

export type CardGridProps = {
  children: ReactNode
  /** A Home shelf: one row of as many cards as fit; the rest are clipped, not wrapped. */
  singleRow?: boolean
}

/** A shelf of cards that fills the screen width with as many 176 px columns as fit. */
export const CardGrid = ({ children, singleRow = false }: CardGridProps) => (
  <div
    className={cn(
      'grid grid-cols-[repeat(auto-fill,minmax(176px,1fr))] gap-x-4',
      singleRow ? 'auto-rows-[0] grid-rows-[auto] gap-y-0 overflow-hidden' : 'gap-y-4',
    )}
  >
    {children}
  </div>
)
