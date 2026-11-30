import { Popover, PopoverContent, PopoverTrigger } from '@bitrate/ui-react'
import { BarChart3, LogOut, Settings, User, Users } from 'lucide-react'
import { useState } from 'react'
import { useLogout } from '@/entities/session/api/useLogout'
import { useSessionUser } from '@/entities/session/model/useSessionUser'
import { ThemeSwitch } from '@/features/theme-switch/ThemeSwitch'
import { ROUTES } from '@/shared/config/routes'
import { useT } from '@/shared/i18n/useT'
import { MenuItem } from '@/shared/ui/MenuItem'
import { UserAvatar } from '@/shared/ui/UserAvatar'

/** The avatar menu: the listener's pages, the theme, and signing out. */
export const AccountMenu = () => {
  const t = useT()
  const user = useSessionUser()
  const logout = useLogout()
  const [open, setOpen] = useState(false)
  const close = () => setOpen(false)

  if (!user) return null

  return (
    <Popover onOpenChange={setOpen} open={open}>
      <PopoverTrigger aria-label={t('shell.account')} className="rounded-full">
        <UserAvatar avatar={user.avatar} username={user.username} />
      </PopoverTrigger>
      <PopoverContent align="end" className="w-64 p-2" sideOffset={8}>
        <div className="px-2.5 pt-1.5 pb-2.5">
          <p className="truncate font-semibold text-foreground text-sm">{user.username}</p>
          <p className="truncate text-muted-foreground text-xs">{user.email}</p>
        </div>
        <MenuItem href={ROUTES.profile} icon={User} onSelect={close}>
          {t('shell.menu.profile')}
        </MenuItem>
        <MenuItem href={ROUTES.friends} icon={Users} onSelect={close}>
          {t('shell.menu.friends')}
        </MenuItem>
        <MenuItem href={ROUTES.stats} icon={BarChart3} onSelect={close}>
          {t('shell.menu.stats')}
        </MenuItem>
        <MenuItem href={ROUTES.settings} icon={Settings} onSelect={close}>
          {t('shell.menu.settings')}
        </MenuItem>
        <div className="my-2 px-2.5">
          <ThemeSwitch />
        </div>
        <MenuItem destructive icon={LogOut} onSelect={() => logout.mutate()}>
          {t('shell.menu.logout')}
        </MenuItem>
      </PopoverContent>
    </Popover>
  )
}
