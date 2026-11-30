import type { ReactNode } from 'react'

export type CardGridProps = {
  children: ReactNode
}

/** A shelf of cards that fills the screen width with as many 176 px columns as fit. */
export const CardGrid = ({ children }: CardGridProps) => (
  <div className="grid grid-cols-[repeat(auto-fill,minmax(176px,1fr))] gap-4">{children}</div>
)
