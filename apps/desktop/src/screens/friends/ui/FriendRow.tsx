import { cn } from '@bitrate/ui-react'
import { Headphones } from 'lucide-react'
import { usePresenceText } from '@/entities/social/model/usePresenceText'
import type { Friend } from '@/shared/api/schemas/social'
import { ROUTES } from '@/shared/config/routes'
import { AppLink } from '@/shared/ui/AppLink'
import { UserAvatar } from '@/shared/ui/UserAvatar'
import { FriendMenu } from './FriendMenu'

export type FriendRowProps = {
  friend: Friend
}

const DOT = {
  online: 'bg-success',
  away: 'bg-amber-400',
  offline: 'border border-muted-foreground',
} as const

/** The design's friend row: avatar, name, what they are doing, and the friend menu. */
export const FriendRow = ({ friend }: FriendRowProps) => {
  const { text, listening } = usePresenceText(friend)

  return (
    <li className="flex h-16 items-center gap-3 border-border border-b last:border-b-0">
      <AppLink
        className="flex min-w-0 flex-1 items-center gap-3"
        href={ROUTES.user(friend.user.username)}
      >
        <UserAvatar
          avatar={friend.user.avatar}
          className="size-10"
          username={friend.user.username}
        />
        <span className="flex min-w-0 flex-col">
          <span className="truncate font-semibold text-foreground text-sm">
            {friend.user.username}
          </span>
          <span
            className={cn(
              'flex items-center gap-1.5 truncate text-xs',
              listening ? 'text-primary' : 'text-muted-foreground',
            )}
          >
            {listening ? (
              <Headphones aria-hidden="true" className="size-3" />
            ) : (
              <span
                aria-hidden="true"
                className={cn('size-2 rounded-full', DOT[friend.presence.status])}
              />
            )}
            {text}
          </span>
        </span>
      </AppLink>
      <FriendMenu user={friend.user} />
    </li>
  )
}
