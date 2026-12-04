import { cn } from '@bitrate/ui-react'
import type { LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'
import { AppLink } from './AppLink'

export type MenuItemProps = {
  icon: LucideIcon
  children: ReactNode
  /** A screen to open; otherwise the item is a button running `onSelect`. */
  href?: string
  onSelect?: () => void
  destructive?: boolean
}

const itemClass = (destructive: boolean) =>
  cn(
    'flex w-full items-center gap-3 rounded-md px-2.5 py-2 text-left text-sm transition-colors',
    destructive
      ? 'text-destructive hover:bg-error-surface'
      : 'text-foreground hover:bg-surface-hover',
  )

/** One row of a menu (the design's `Menu/Item` and `Menu/Item Destructive`). */
export const MenuItem = ({
  icon: Icon,
  children,
  href,
  onSelect,
  destructive = false,
}: MenuItemProps) => {
  const content = (
    <>
      <Icon aria-hidden="true" className="size-4 text-muted-foreground" />
      {children}
    </>
  )

  return href ? (
    <AppLink className={itemClass(destructive)} href={href} onClick={onSelect}>
      {content}
    </AppLink>
  ) : (
    <button className={itemClass(destructive)} onClick={onSelect} type="button">
      {content}
    </button>
  )
}
