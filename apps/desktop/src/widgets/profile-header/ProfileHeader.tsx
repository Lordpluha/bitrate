import type { ReactNode } from 'react'
import type { PublicUser } from '@/shared/api/schemas/common'
import { useT } from '@/shared/i18n/useT'
import { UserAvatar } from '@/shared/ui/UserAvatar'

export type ProfileHeaderProps = {
  user: PublicUser
  /** Follow on someone else's profile; Edit profile and Settings on your own. */
  actions: ReactNode
}

/** The design's profile head: a large avatar, the name in display type, the bio and actions. */
export const ProfileHeader = ({ user, actions }: ProfileHeaderProps) => {
  const t = useT()

  return (
    <header className="flex items-center gap-8">
      <UserAvatar avatar={user.avatar} className="size-[180px] text-5xl" username={user.username} />
      <div className="flex min-w-0 flex-col gap-2">
        <p className="font-semibold text-foreground text-xs">{t('social.profile.eyebrow')}</p>
        <h1 className="truncate font-display font-semibold text-[72px] text-foreground leading-none">
          {user.username}
        </h1>
        {user.description && <p className="text-muted-foreground text-sm">{user.description}</p>}
        <div className="mt-1 flex items-center gap-2">{actions}</div>
      </div>
    </header>
  )
}
