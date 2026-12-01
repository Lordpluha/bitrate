import { cn } from '@bitrate/ui-react'
import { useLocation } from '@tanstack/react-router'
import { useT } from '@/shared/i18n/useT'
import { AppLink } from '@/shared/ui/AppLink'
import { Cover } from '@/shared/ui/Cover'
import type { LibraryItem } from './useLibraryItems'

export type LibraryRowProps = {
  item: LibraryItem
  /** Cover only, for the collapsed library. */
  compact?: boolean
}

/** A saved playlist or album: cover, title, and what it is (`Library Item/Default`). */
export const LibraryRow = ({ item, compact = false }: LibraryRowProps) => {
  const t = useT()
  const pathname = useLocation({ select: (location) => location.pathname })
  const active = pathname === item.href
  const kind = t(`shell.kind.${item.kind}`)
  const meta = item.owner ? `${kind} · ${item.owner}` : kind

  return (
    <AppLink
      aria-current={active ? 'page' : undefined}
      aria-label={compact ? item.title : undefined}
      className={cn(
        'flex items-center gap-3 rounded-md transition-colors hover:bg-surface-hover',
        compact ? 'size-11 justify-center' : 'h-[52px] px-1.5',
        active && 'bg-muted',
      )}
      href={item.href}
      title={compact ? item.title : undefined}
    >
      <Cover className="size-10" src={item.coverUrl} />
      {!compact && (
        <span className="flex min-w-0 flex-col gap-[3px]">
          <span className="truncate font-semibold text-[13px] text-foreground">{item.title}</span>
          <span className="truncate text-[11px] text-muted-foreground">{meta}</span>
        </span>
      )}
    </AppLink>
  )
}
