import { cn } from '@bitrate/ui-react'
import { Bell, Disc3, ListMusic, type LucideIcon, UserPlus } from 'lucide-react'
import type { Notification } from '@/entities/notifications/api/notificationsQuery'
import {
  type NotificationCategory,
  notificationCategory,
} from '@/entities/notifications/model/notificationCategory'
import { notificationHref } from '@/entities/notifications/model/notificationHref'
import { formatRelativeTime } from '@/shared/i18n/formatRelativeTime'
import { useLanguageStore } from '@/shared/i18n/useLanguageStore'
import { useT } from '@/shared/i18n/useT'
import { AppLink } from '@/shared/ui/AppLink'

export type NotificationRowProps = {
  notification: Notification
  onOpen: () => void
}

const ICONS: Record<NotificationCategory, LucideIcon> = {
  followers: UserPlus,
  releases: Disc3,
  playlists: ListMusic,
  other: Bell,
}

/** The design's notification row: icon, title, an artist's message, when, and an unread dot. */
export const NotificationRow = ({ notification, onOpen }: NotificationRowProps) => {
  const t = useT()
  const language = useLanguageStore((state) => state.language)
  const Icon = ICONS[notificationCategory(notification.type)]
  const unread = !notification.readAt
  const href = notificationHref(notification)
  const className = cn(
    'flex w-full items-start gap-4 rounded-xl px-4 py-3 text-left transition-colors hover:bg-surface-hover',
    unread && 'bg-card',
  )

  const body = (
    <>
      <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-muted text-foreground">
        <Icon aria-hidden="true" className="size-4" />
      </span>
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="font-semibold text-foreground text-sm">{notification.title}</span>
        {notification.body && (
          <span className="text-muted-foreground text-sm">{notification.body}</span>
        )}
        <time className="text-muted-foreground text-xs" dateTime={notification.createdAt}>
          {formatRelativeTime(notification.createdAt, new Date(), language)}
        </time>
      </span>
      {unread && (
        <span className="mt-2 size-2 shrink-0 rounded-full bg-primary">
          <span className="sr-only">{t('social.notifications.unread')}</span>
        </span>
      )}
    </>
  )

  return href ? (
    <AppLink className={className} href={href} onClick={onOpen}>
      {body}
    </AppLink>
  ) : (
    <button className={className} onClick={onOpen} type="button">
      {body}
    </button>
  )
}
