import { useQuery } from '@tanstack/react-query'
import { Activity as ActivityIcon } from 'lucide-react'
import { activityQuery } from '@/entities/social/api/activityQuery'
import { useT } from '@/shared/i18n/useT'
import { FailureState } from '@/shared/ui/FailureState'
import { QueryBoundary } from '@/shared/ui/QueryBoundary'
import { SkeletonLine } from '@/shared/ui/SkeletonLine'
import { StateMessage } from '@/shared/ui/StateMessage'
import { ActivityRow } from './ui/ActivityRow'

const SKELETON_ROWS = ['r1', 'r2', 'r3', 'r4'] as const

/** `Activity`: what the listeners you follow played most recently this week. */
export const ActivityScreen = () => {
  const t = useT()
  const activity = useQuery(activityQuery)

  return (
    <div className="flex max-w-[860px] flex-col gap-6 p-8">
      <h1 className="font-display font-semibold text-[34px] text-foreground">
        {t('social.activity.title')}
      </h1>
      <QueryBoundary
        empty={
          <StateMessage
            description={t('social.activity.emptyDescription')}
            icon={ActivityIcon}
            title={t('social.activity.emptyTitle')}
          />
        }
        error={(retry) => (
          <FailureState
            description={t('social.activity.errorDescription')}
            onRetry={retry}
            title={t('social.activity.errorTitle')}
          />
        )}
        isEmpty={(list) => list.length === 0}
        loading={
          <div aria-busy="true" className="flex flex-col gap-3" role="status">
            <span className="sr-only">{t('common.loading')}</span>
            {SKELETON_ROWS.map((row) => (
              <SkeletonLine className="h-16" key={row} />
            ))}
          </div>
        }
        query={activity}
      >
        {(list) => (
          <ul className="flex flex-col">
            {list.map((item) => (
              <ActivityRow activity={item} key={`${item.user.id}:${item.listenedAt}`} />
            ))}
          </ul>
        )}
      </QueryBoundary>
    </div>
  )
}
