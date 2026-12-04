import type { Friend } from '@/shared/api/schemas/social'
import { FriendRow } from './FriendRow'

export type FriendGroupProps = {
  title: string
  friends: readonly Friend[]
}

/** A titled list of friends: Online or Offline. Left out when it has nobody. */
export const FriendGroup = ({ title, friends }: FriendGroupProps) =>
  friends.length === 0 ? null : (
    <section className="flex flex-col gap-2">
      <h2 className="font-display font-semibold text-[22px] text-foreground">{title}</h2>
      <ul className="flex flex-col">
        {friends.map((friend) => (
          <FriendRow friend={friend} key={friend.user.id} />
        ))}
      </ul>
    </section>
  )
