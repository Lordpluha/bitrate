import { useT } from '@/shared/i18n/useT'
import { FriendsHeader } from '@/widgets/friends-header/FriendsHeader'
import { RequestList } from './ui/RequestList'

/** `Friends / Requests`: requests to answer, then those still waiting on someone else. */
export const FriendRequestsScreen = () => {
  const t = useT()

  return (
    <div className="flex max-w-[860px] flex-col gap-8 p-8">
      <FriendsHeader section="requests" title={t('social.requests.title')} />
      <RequestList direction="incoming" />
      <RequestList direction="outgoing" />
    </div>
  )
}
