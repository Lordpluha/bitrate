import { useT } from '@/shared/i18n/useT'
import { SkeletonLine } from '@/shared/ui/SkeletonLine'
import { LibraryRow } from './LibraryRow'
import { useLibraryItems } from './useLibraryItems'

/** Placeholder rows shown while the library loads, keyed by slot. */
const SKELETON_SLOTS = ['first', 'second', 'third', 'fourth', 'fifth'] as const

export type LibraryListProps = {
  compact: boolean
}

/** The saved playlists and albums, with their loading, error and empty states. */
export const LibraryList = ({ compact }: LibraryListProps) => {
  const t = useT()
  const { items, isPending, isError, retry } = useLibraryItems()

  if (isPending) {
    return (
      <div className="flex flex-col gap-2" role="status">
        {SKELETON_SLOTS.map((slot) => (
          <SkeletonLine className={compact ? 'size-10' : 'h-11'} key={slot} />
        ))}
        <span className="sr-only">{t('common.loading')}</span>
      </div>
    )
  }
  if (isError && items.length === 0) {
    return compact ? null : (
      <button
        className="text-left text-accent text-xs hover:underline"
        onClick={retry}
        type="button"
      >
        {t('common.retry')}
      </button>
    )
  }
  if (items.length === 0) {
    return compact ? null : (
      <p className="text-muted-foreground text-xs">{t('shell.libraryEmpty')}</p>
    )
  }

  return (
    <ul className={compact ? 'flex flex-col items-center gap-2.5' : 'flex flex-col gap-0.5'}>
      {items.map((item) => (
        <li key={`${item.kind}:${item.id}`}>
          <LibraryRow compact={compact} item={item} />
        </li>
      ))}
    </ul>
  )
}
