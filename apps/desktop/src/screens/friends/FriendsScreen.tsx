import { useQuery } from '@tanstack/react-query'
import { useLocation } from '@tanstack/react-router'
import { Users } from 'lucide-react'
import { friendsQuery } from '@/entities/social/api/friendsQuery'
import { useT } from '@/shared/i18n/useT'
import { FailureState } from '@/shared/ui/FailureState'
import { QueryBoundary } from '@/shared/ui/QueryBoundary'
import { SkeletonLine } from '@/shared/ui/SkeletonLine'
import { StateMessage } from '@/shared/ui/StateMessage'
import { FriendsHeader } from '@/widgets/friends-header/FriendsHeader'
import { FriendGroup } from './ui/FriendGroup'
import { OnlineNow } from './ui/OnlineNow'

const SKELETON_ROWS = ['r1', 'r2', 'r3', 'r4', 'r5'] as const

/** `Friends`: who is around, what they are playing, and everyone else; `?status=online` narrows. */
export const FriendsScreen = () => {
  const t = useT()
  const onlineOnly = useLocation({
    select: (location) => new URLSearchParams(location.searchStr).get('status') === 'online',
  })
  const friends = useQuery(friendsQuery)

  return (
    <div className="flex max-w-[860px] flex-col gap-8 p-8">
      <FriendsHeader section={onlineOnly ? 'online' : 'all'} title={t('social.friends.title')} />
      <QueryBoundary
        empty={
          <StateMessage
            description={t('social.friends.emptyDescription')}
            icon={Users}
            title={t('social.friends.emptyTitle')}
          />
        }
        error={(retry) => (
          <FailureState
            description={t('social.friends.errorDescription')}
            onRetry={retry}
            title={t('social.friends.errorTitle')}
          />
        )}
        isEmpty={(list) => list.length === 0}
        loading={
          <div aria-busy="true" className="flex flex-col gap-3" role="status">
            <span className="sr-only">{t('common.loading')}</span>
            {SKELETON_ROWS.map((row) => (
              <SkeletonLine className="h-14" key={row} />
            ))}
          </div>
        }
        query={friends}
      >
        {(list) => {
          const around = list.filter(({ presence }) => presence.status !== 'offline')
          const offline = list.filter(({ presence }) => presence.status === 'offline')
          if (onlineOnly && around.length === 0) {
            return (
              <StateMessage
                description={t('social.friends.nobodyOnlineDescription')}
                icon={Users}
                title={t('social.friends.nobodyOnlineTitle')}
              />
            )
          }
          return (
            <>
              {!onlineOnly && <OnlineNow friends={around} />}
              <FriendGroup
                friends={around}
                title={t('social.friends.online', { count: around.length })}
              />
              {!onlineOnly && (
                <FriendGroup
                  friends={offline}
                  title={t('social.friends.offline', { count: offline.length })}
                />
              )}
            </>
          )
        }}
      </QueryBoundary>
    </div>
  )
}
