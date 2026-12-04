import type { Friend } from '@/shared/api/schemas/social'
import { ROUTES } from '@/shared/config/routes'
import { useT } from '@/shared/i18n/useT'
import { AppLink } from '@/shared/ui/AppLink'
import { UserAvatar } from '@/shared/ui/UserAvatar'

export type OnlineNowProps = {
  friends: readonly Friend[]
}

/** The design's `Online now` strip: a ringed avatar for every friend who is around. */
export const OnlineNow = ({ friends }: OnlineNowProps) => {
  const t = useT()
  if (friends.length === 0) return null

  return (
    <section className="flex flex-col gap-3">
      <h2 className="font-display font-semibold text-[22px] text-foreground">
        {t('social.friends.onlineNow', { count: friends.length })}
      </h2>
      <ul className="flex gap-5 overflow-x-auto pb-1">
        {friends.map(({ user }) => (
          <li key={user.id}>
            <AppLink
              className="flex w-16 flex-col items-center gap-1.5"
              href={ROUTES.user(user.username)}
            >
              <span className="rounded-full p-0.5 ring-2 ring-primary">
                <UserAvatar avatar={user.avatar} className="size-14" username={user.username} />
              </span>
              <span className="w-full truncate text-center text-foreground text-xs">
                {user.username}
              </span>
            </AppLink>
          </li>
        ))}
      </ul>
    </section>
  )
}
