import { Input } from '@bitrate/ui-react'
import { useQuery } from '@tanstack/react-query'
import { SearchX, UserSearch } from 'lucide-react'
import { type ChangeEvent, useState } from 'react'
import { useSessionUser } from '@/entities/session/model/useSessionUser'
import { friendRequestsQuery } from '@/entities/social/api/friendRequestsQuery'
import { friendsQuery } from '@/entities/social/api/friendsQuery'
import { usersSearchQuery } from '@/entities/social/api/usersSearchQuery'
import { useT } from '@/shared/i18n/useT'
import { useDebouncedValue } from '@/shared/lib/useDebouncedValue'
import { FailureState } from '@/shared/ui/FailureState'
import { PersonRow } from '@/shared/ui/PersonRow'
import { QueryBoundary } from '@/shared/ui/QueryBoundary'
import { SkeletonLine } from '@/shared/ui/SkeletonLine'
import { StateMessage } from '@/shared/ui/StateMessage'
import { FriendsHeader } from '@/widgets/friends-header/FriendsHeader'
import { relationTo } from './model/relationTo'
import { PersonAction } from './ui/PersonAction'

/** Wait this long after the last keystroke before searching people. */
const SEARCH_DEBOUNCE_MS = 300

/** `Find friends`: look a listener up by username and send them a friend request. */
export const FindFriendsScreen = () => {
  const t = useT()
  const [value, setValue] = useState('')
  const query = useDebouncedValue(value.trim(), SEARCH_DEBOUNCE_MS)
  const people = useQuery(usersSearchQuery(query))
  const me = useSessionUser()
  const friends = useQuery(friendsQuery).data ?? []
  const sent = useQuery(friendRequestsQuery('outgoing')).data ?? []
  const circle = {
    meId: me?.id ?? null,
    friendIds: new Set(friends.map(({ user }) => user.id)),
    requestedIds: new Set(sent.map(({ user }) => user.id)),
  }

  return (
    <div className="flex max-w-[860px] flex-col gap-6 p-8">
      <FriendsHeader section="find" title={t('social.findPeople.title')} />
      <Input
        aria-label={t('social.findPeople.search')}
        autoFocus
        className="h-10 max-w-[420px]"
        onChange={(event: ChangeEvent<HTMLInputElement>) => setValue(event.target.value)}
        placeholder={t('social.findPeople.search')}
        type="search"
        value={value}
      />
      {query ? (
        <QueryBoundary
          empty={
            <StateMessage
              description={t('social.findPeople.noResultsDescription')}
              icon={SearchX}
              title={t('social.findPeople.noResultsTitle', { query })}
            />
          }
          error={(retry) => (
            <FailureState
              description={t('social.findPeople.errorDescription')}
              homeLink={false}
              onRetry={retry}
              title={t('social.findPeople.errorTitle')}
            />
          )}
          isEmpty={(list) => list.length === 0}
          loading={<SkeletonLine className="h-14" />}
          query={people}
        >
          {(list) => (
            <ul className="flex flex-col">
              {list.map((user) => (
                <PersonRow
                  actions={<PersonAction relation={relationTo(user.id, circle)} userId={user.id} />}
                  detail={user.description}
                  key={user.id}
                  user={user}
                />
              ))}
            </ul>
          )}
        </QueryBoundary>
      ) : (
        <StateMessage
          description={t('social.findPeople.hintDescription')}
          icon={UserSearch}
          title={t('social.findPeople.hintTitle')}
        />
      )}
    </div>
  )
}
