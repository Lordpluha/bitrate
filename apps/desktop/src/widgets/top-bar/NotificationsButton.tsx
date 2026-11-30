import { useQuery } from '@tanstack/react-query'
import { Bell } from 'lucide-react'
import { notificationsQuery } from '@/entities/notifications/api/notificationsQuery'
import { ROUTES } from '@/shared/config/routes'
import { useT } from '@/shared/i18n/useT'
import { AppLink } from '@/shared/ui/AppLink'

/** The bell, with a dot while anything is unread. */
export const NotificationsButton = () => {
  const t = useT()
  const unread = useQuery(notificationsQuery).data?.unread ?? 0

  return (
    <AppLink
      aria-label={t('shell.notifications')}
      className="relative inline-flex size-8 items-center justify-center rounded-lg text-muted-foreground hover:text-foreground"
      href={ROUTES.notifications}
      title={t('shell.notifications')}
    >
      <Bell aria-hidden="true" className="size-[18px]" />
      {unread > 0 && (
        <span className="absolute top-1.5 right-1.5 size-2 rounded-full bg-primary ring-2 ring-background" />
      )}
    </AppLink>
  )
}
