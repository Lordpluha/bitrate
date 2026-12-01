import { Disc3, Library, SearchX } from 'lucide-react'
import { useState } from 'react'
import { useT } from '@/shared/i18n/useT'
import { FailureState } from '@/shared/ui/FailureState'
import { SkeletonLine } from '@/shared/ui/SkeletonLine'
import { StateMessage } from '@/shared/ui/StateMessage'
import { CardGrid } from '@/shared/ui/content/CardGrid'
import { MediaCard } from '@/shared/ui/content/MediaCard'
import { type LibraryItem, useLibraryItems } from '@/widgets/library-panel/useLibraryItems'
import { arrangeLibrary, type LibrarySort } from '../model/arrangeLibrary'
import { LibraryToolbar } from './LibraryToolbar'

export type CollectionsTabProps = {
  /** `album` for the Albums tab; the Playlists tab shows the whole library. */
  kind?: LibraryItem['kind']
  onCreate: () => void
}

const SKELETON_CARDS = ['c1', 'c2', 'c3', 'c4', 'c5', 'c6', 'c7', 'c8'] as const

/** The Playlists and Albums tabs: filter, sort and the library as cards. */
export const CollectionsTab = ({ kind, onCreate }: CollectionsTabProps) => {
  const t = useT()
  const library = useLibraryItems()
  const [query, setQuery] = useState('')
  const [sort, setSort] = useState<LibrarySort>('recent')
  const all = arrangeLibrary(library.items, { query: '', sort, kind })
  const shown = arrangeLibrary(all, { query, sort })

  if (library.isPending) {
    return (
      <div aria-busy="true" role="status">
        <span className="sr-only">{t('common.loading')}</span>
        <CardGrid>
          {SKELETON_CARDS.map((card) => (
            <SkeletonLine className="aspect-[3/4] rounded-[14px]" key={card} />
          ))}
        </CardGrid>
      </div>
    )
  }
  if (library.isError && all.length === 0) {
    return (
      <FailureState
        description={t('library.errorDescription')}
        onRetry={library.retry}
        title={t('library.errorTitle')}
      />
    )
  }
  if (all.length === 0) {
    return kind === 'album' ? (
      <StateMessage
        description={t('library.albumsEmptyDescription')}
        icon={Disc3}
        title={t('library.albumsEmptyTitle')}
      />
    ) : (
      <StateMessage
        action={{ label: t('library.create'), onClick: onCreate }}
        description={t('library.emptyDescription')}
        icon={Library}
        title={t('library.emptyTitle')}
      />
    )
  }

  return (
    <div className="flex flex-col gap-6">
      <LibraryToolbar onQueryChange={setQuery} onSortChange={setSort} query={query} sort={sort} />
      {shown.length === 0 ? (
        <StateMessage icon={SearchX} title={t('library.noMatches', { query: query.trim() })} />
      ) : (
        <CardGrid>
          {shown.map((item) => (
            <MediaCard
              coverUrl={item.coverUrl}
              href={item.href}
              key={`${item.kind}:${item.id}`}
              subtitle={[t(`shell.kind.${item.kind}`), item.owner].filter(Boolean).join(' · ')}
              title={item.title}
            />
          ))}
        </CardGrid>
      )}
    </div>
  )
}
