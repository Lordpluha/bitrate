import { Spinner } from '@bitrate/ui-react'
import { useInfiniteQuery } from '@tanstack/react-query'
import { History } from 'lucide-react'
import { historyPagesQuery } from '@/entities/history/api/historyPagesQuery'
import { useT } from '@/shared/i18n/useT'
import { useLoadMore } from '@/shared/lib/useLoadMore'
import { FailureState } from '@/shared/ui/FailureState'
import { QueryBoundary } from '@/shared/ui/QueryBoundary'
import { StateMessage } from '@/shared/ui/StateMessage'
import { CollectionSkeleton } from '@/shared/ui/content/CollectionSkeleton'
import { groupByDay } from './model/groupByDay'
import { ClearHistoryButton } from './ui/ClearHistoryButton'
import { DayGroup } from './ui/DayGroup'

/** `Recents`: everything the listener played, grouped by day, loading more on scroll. */
export const RecentsScreen = () => {
  const t = useT()
  const history = useInfiniteQuery({
    ...historyPagesQuery,
    select: (data) => data.pages.flatMap((page) => page.data),
  })
  const loadMoreRef = useLoadMore(history)

  return (
    <div className="flex flex-col gap-6 p-8">
      <header className="flex items-center justify-between gap-4">
        <h1 className="font-display font-semibold text-[34px] text-foreground">
          {t('library.recents.title')}
        </h1>
        {(history.data?.length ?? 0) > 0 && <ClearHistoryButton />}
      </header>
      <QueryBoundary
        empty={
          <StateMessage
            description={t('library.historyEmptyDescription')}
            icon={History}
            title={t('library.historyEmptyTitle')}
          />
        }
        error={(retry) => (
          <FailureState
            description={t('library.recents.errorDescription')}
            onRetry={retry}
            title={t('library.recents.errorTitle')}
          />
        )}
        isEmpty={(entries) => entries.length === 0}
        loading={<CollectionSkeleton />}
        query={history}
      >
        {(entries) => (
          <div className="flex flex-col gap-8">
            {groupByDay(entries, new Date()).map((group) => (
              <DayGroup day={group.day} entries={group.entries} key={group.day} />
            ))}
            <div ref={loadMoreRef} />
            {history.isFetchingNextPage && (
              <p
                className="flex items-center justify-center gap-2 text-muted-foreground text-sm"
                role="status"
              >
                <Spinner aria-hidden="true" className="size-4" />
                {t('library.recents.loadingMore')}
              </p>
            )}
          </div>
        )}
      </QueryBoundary>
    </div>
  )
}
