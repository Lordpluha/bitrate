import { Button } from '@bitrate/ui-react'
import { useQuery } from '@tanstack/react-query'
import { Inbox, Send } from 'lucide-react'
import {
  type FriendRequestDirection,
  friendRequestsQuery,
} from '@/entities/social/api/friendRequestsQuery'
import { useFriendActions } from '@/entities/social/api/useFriendActions'
import { formatRelativeTime } from '@/shared/i18n/formatRelativeTime'
import { useLanguageStore } from '@/shared/i18n/useLanguageStore'
import { useT } from '@/shared/i18n/useT'
import { FailureState } from '@/shared/ui/FailureState'
import { PersonRow } from '@/shared/ui/PersonRow'
import { QueryBoundary } from '@/shared/ui/QueryBoundary'
import { SkeletonLine } from '@/shared/ui/SkeletonLine'
import { StateMessage } from '@/shared/ui/StateMessage'

export type RequestListProps = {
  direction: FriendRequestDirection
}

/** Received requests to accept or decline, or sent ones to cancel. */
export const RequestList = ({ direction }: RequestListProps) => {
  const t = useT()
  const language = useLanguageStore((state) => state.language)
  const requests = useQuery(friendRequestsQuery(direction))
  const { accept, decline, cancel } = useFriendActions()
  const incoming = direction === 'incoming'

  return (
    <section className="flex flex-col gap-2">
      <h2 className="font-display font-semibold text-[22px] text-foreground">
        {t(`social.requests.${direction}`)}
      </h2>
      <QueryBoundary
        empty={
          <StateMessage
            className="min-h-40"
            description={t(`social.requests.${direction}EmptyDescription`)}
            icon={incoming ? Inbox : Send}
            title={t(`social.requests.${direction}EmptyTitle`)}
          />
        }
        error={(retry) => (
          <FailureState
            description={t('social.requests.errorDescription')}
            homeLink={false}
            onRetry={retry}
            title={t('social.requests.errorTitle')}
          />
        )}
        isEmpty={(list) => list.length === 0}
        loading={<SkeletonLine className="h-14" />}
        query={requests}
      >
        {(list) => (
          <ul className="flex flex-col">
            {list.map((request) => (
              <PersonRow
                actions={
                  incoming ? (
                    <>
                      <Button
                        disabled={accept.isPending}
                        onClick={() => accept.mutate(request.id)}
                        size="sm"
                        variant="primary"
                      >
                        {t('social.requests.accept')}
                      </Button>
                      <Button
                        disabled={decline.isPending}
                        onClick={() => decline.mutate(request.id)}
                        size="sm"
                        variant="outline"
                      >
                        {t('social.requests.decline')}
                      </Button>
                    </>
                  ) : (
                    <Button
                      disabled={cancel.isPending}
                      onClick={() => cancel.mutate(request.id)}
                      size="sm"
                      variant="outline"
                    >
                      {t('social.requests.cancel')}
                    </Button>
                  )
                }
                detail={t('social.requests.sent', {
                  time: formatRelativeTime(request.createdAt, new Date(), language),
                })}
                key={request.id}
                user={request.user}
              />
            ))}
          </ul>
        )}
      </QueryBoundary>
    </section>
  )
}
