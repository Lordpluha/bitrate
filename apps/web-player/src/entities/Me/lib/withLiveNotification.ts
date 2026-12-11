import type { z } from 'zod'
import type { notificationsSchema } from '@/entities/Me/api/client/me.schemas'
import type { NotificationEvent } from '@/entities/Me/api/client/notificationEvents.schemas'

type NotificationsPage = z.infer<typeof notificationsSchema>

/** Input for {@link withLiveNotification}. */
interface WithLiveNotificationInput {
  page: NotificationsPage
  event: NotificationEvent
}

/**
 * One cached page of notifications after a live one arrived: the first page gains it on top
 * (keeping its size), every page takes the new unread count. A row already shown is not
 * repeated, so a replayed event changes nothing but the count.
 */
export function withLiveNotification({
  page,
  event: { notification, unreadCount },
}: WithLiveNotificationInput): NotificationsPage {
  const known = page.data.some((item) => item.id === notification.id)
  if (page.page !== 1 || known) return { ...page, unread: unreadCount }
  return {
    ...page,
    data: [notification, ...page.data].slice(0, page.limit),
    total: page.total + 1,
    unread: unreadCount,
  }
}
