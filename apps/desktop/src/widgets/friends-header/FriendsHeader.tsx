import { cn } from '@bitrate/ui-react'
import { useQuery } from '@tanstack/react-query'
import { UserPlus } from 'lucide-react'
import { friendRequestsQuery } from '@/entities/social/api/friendRequestsQuery'
import { friendsQuery } from '@/entities/social/api/friendsQuery'
import { ROUTES } from '@/shared/config/routes'
import { useT } from '@/shared/i18n/useT'
import { AppLink } from '@/shared/ui/AppLink'

/** Which Friends screen is open. */
export type FriendsSection = 'all' | 'online' | 'requests' | 'find'

export type FriendsHeaderProps = {
  section: FriendsSection
  title: string
}

/** The Friends screens' shared head: the title, Find friends, and All / Online / Requests. */
export const FriendsHeader = ({ section, title }: FriendsHeaderProps) => {
  const t = useT()
  const friends = useQuery(friendsQuery).data ?? []
  const requests = useQuery(friendRequestsQuery('incoming')).data ?? []
  const online = friends.filter(({ presence }) => presence.status !== 'offline').length
  const tabs = [
    { id: 'all', href: ROUTES.friends, label: t('social.friends.all', { count: friends.length }) },
    {
      id: 'online',
      href: `${ROUTES.friends}?status=online`,
      label: t('social.friends.online', { count: online }),
    },
    {
      id: 'requests',
      href: ROUTES.friendRequests,
      label: t('social.friends.requests', { count: requests.length }),
    },
  ] as const

  return (
    <header className="flex flex-col gap-5">
      <div className="flex items-center justify-between gap-4">
        <h1 className="font-display font-semibold text-[34px] text-foreground">{title}</h1>
        {section !== 'find' && (
          <AppLink
            className="inline-flex h-9 items-center gap-2 rounded-md bg-primary px-4 font-semibold text-primary-foreground text-sm hover:bg-primary-hover"
            href={ROUTES.findFriends}
          >
            <UserPlus aria-hidden="true" className="size-4" />
            {t('social.friends.find')}
          </AppLink>
        )}
      </div>
      <nav aria-label={t('social.friends.sections')} className="flex gap-1">
        {tabs.map((tab) => (
          <AppLink
            aria-current={section === tab.id ? 'page' : undefined}
            className={cn(
              'h-8 rounded-md px-3 font-semibold text-[13px] leading-8 transition-colors',
              section === tab.id
                ? 'bg-muted text-foreground'
                : 'text-muted-foreground hover:text-foreground',
            )}
            href={tab.href}
            key={tab.id}
          >
            {tab.label}
          </AppLink>
        ))}
      </nav>
    </header>
  )
}
