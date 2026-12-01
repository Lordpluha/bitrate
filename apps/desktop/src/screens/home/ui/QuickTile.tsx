import type { ReactNode } from 'react'
import { AppLink } from '@/shared/ui/AppLink'

export type QuickTileProps = {
  title: string
  href: string
  /** The 56 px artwork on the tile's left edge. */
  artwork: ReactNode
}

/** The design's `Quick Tile`: artwork flush left and a title, linking to a collection. */
export const QuickTile = ({ title, href, artwork }: QuickTileProps) => (
  <AppLink
    className="flex h-14 min-w-0 items-center gap-3 overflow-hidden rounded-md bg-card pr-3 transition-colors hover:bg-surface-hover"
    href={href}
  >
    {artwork}
    <span className="truncate font-semibold text-foreground text-sm">{title}</span>
  </AppLink>
)
