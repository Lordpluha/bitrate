import { z } from 'zod'
import { notificationSchema } from '@/entities/Me/api/client/me.schemas'

/** `ready` and `unread` events of `GET /me/notifications/stream`. */
export const unreadEventSchema = z.object({ unreadCount: z.number() })

/** A `notification` event: one new row plus the listener's unread count after it. */
export const notificationEventSchema = z.object({
  notification: notificationSchema,
  unreadCount: z.number(),
})

export type NotificationEvent = z.infer<typeof notificationEventSchema>
