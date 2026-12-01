import { Button } from '@bitrate/ui-react'
import { useQuery } from '@tanstack/react-query'
import { BellOff } from 'lucide-react'
import { useState } from 'react'
import { notificationsQuery } from '@/entities/notifications/api/notificationsQuery'
import { useMarkNotificationsRead } from '@/entities/notifications/api/useMarkNotificationsRead'
import {
  type NotificationCategory,
  notificationCategory,
} from '@/entities/notifications/model/notificationCategory'
import { useT } from '@/shared/i18n/useT'
import { FailureState } from '@/shared/ui/FailureState'
import { FilterChip } from '@/shared/ui/FilterChip'
import { QueryBoundary } from '@/shared/ui/QueryBoundary'
import { SkeletonLine } from '@/shared/ui/SkeletonLine'
import { StateMessage } from '@/shared/ui/StateMessage'
import { NotificationRow } from './ui/NotificationRow'

type Filter = Exclude<NotificationCategory, 'other'> | 'all'

const FILTERS: readonly Filter[] = ['all', 'followers', 'releases', 'playlists']
const SKELETON_ROWS = ['r1', 'r2', 'r3', 'r4'] as const

/** `Notifications`: followers, releases and playlist changes, filterable, readable in place. */
export const NotificationsScreen = () => {
  const t = useT()
  const [filter, setFilter] = useState<Filter>('all')
  const notifications = useQuery({
    ...notificationsQuery,
    select: ({ data, unread }) => ({
      unread,
      list: data.filter((item) => filter === 'all' || notificationCategory(item.type) === filter),
    }),
  })
  const { markOne, markAll } = useMarkNotificationsRead()
  const unread = notifications.data?.unread ?? 0

  return (
    <div className="flex max-w-[760px] flex-col gap-6 p-8">
      <header className="flex items-center justify-between gap-4">
        <h1 className="font-display font-semibold text-[34px] text-foreground">
          {t('social.notifications.title')}
        </h1>
        {unread > 0 && (
          <Button
            disabled={markAll.isPending}
            onClick={() => markAll.mutate()}
            size="sm"
            variant="ghost"
          >
            {t('social.notifications.markAllRead')}
          </Button>
        )}
      </header>
      <fieldset className="flex flex-wrap gap-2">
        <legend className="sr-only">{t('social.notifications.filters')}</legend>
        {FILTERS.map((option) => (
          <FilterChip active={filter === option} key={option} onClick={() => setFilter(option)}>
            {t(`social.notifications.${option}`)}
          </FilterChip>
        ))}
      </fieldset>
      <QueryBoundary
        empty={
          <StateMessage
            description={t('social.notifications.caughtUpDescription')}
            icon={BellOff}
            title={t('social.notifications.caughtUpTitle')}
          />
        }
        error={(retry) => (
          <FailureState
            description={t('social.notifications.errorDescription')}
            onRetry={retry}
            title={t('social.notifications.errorTitle')}
          />
        )}
        isEmpty={({ list }) => list.length === 0}
        loading={
          <div aria-busy="true" className="flex flex-col gap-2" role="status">
            <span className="sr-only">{t('common.loading')}</span>
            {SKELETON_ROWS.map((row) => (
              <SkeletonLine className="h-16 rounded-xl" key={row} />
            ))}
          </div>
        }
        query={notifications}
      >
        {({ list }) => (
          <ul className="flex flex-col gap-1">
            {list.map((notification) => (
              <li key={notification.id}>
                <NotificationRow
                  notification={notification}
                  onOpen={() => {
                    if (!notification.readAt) markOne.mutate(notification.id)
                  }}
                />
              </li>
            ))}
          </ul>
        )}
      </QueryBoundary>
    </div>
  )
}
