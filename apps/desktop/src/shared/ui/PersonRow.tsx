import type { ReactNode } from 'react'
import type { PublicUser } from '@/shared/api/schemas/common'
import { ROUTES } from '@/shared/config/routes'
import { AppLink } from './AppLink'
import { UserAvatar } from './UserAvatar'

export type PersonRowProps = {
  user: PublicUser
  /** The line under the name: when a request was sent, a bio. */
  detail?: string | null
  /** The row's buttons: accept and decline, add friend… */
  actions?: ReactNode
}

/** A listener in a list: avatar and name linking to their profile, a detail and actions. */
export const PersonRow = ({ user, detail, actions }: PersonRowProps) => (
  <li className="flex h-16 items-center gap-3 border-border border-b last:border-b-0">
    <AppLink className="flex min-w-0 flex-1 items-center gap-3" href={ROUTES.user(user.username)}>
      <UserAvatar avatar={user.avatar} className="size-10" username={user.username} />
      <span className="flex min-w-0 flex-col">
        <span className="truncate font-semibold text-foreground text-sm">{user.username}</span>
        {detail && <span className="truncate text-muted-foreground text-xs">{detail}</span>}
      </span>
    </AppLink>
    {actions && <div className="flex shrink-0 items-center gap-2">{actions}</div>}
  </li>
)
