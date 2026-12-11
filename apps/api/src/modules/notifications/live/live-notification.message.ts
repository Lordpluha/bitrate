import { z } from 'zod'

/**
 * What travels on a listener's realtime channel: a stored row as `GET /me/notifications`
 * returns it, or a hint that the unread count moved (read, read-all). The stream re-counts
 * unread rows itself, so the publisher never pays a count per follower on a fan-out.
 */
const liveNotificationMessageSchema = z.discriminatedUnion('type', [
  z.object({
    type: z.literal('notification'),
    notification: z.looseObject({ id: z.string(), userId: z.string() }),
  }),
  z.object({ type: z.literal('unread') }),
])

/** One message on a listener's notifications channel. */
export type LiveNotificationMessage = z.infer<typeof liveNotificationMessageSchema>

export const parseLiveNotificationMessage = (data: unknown) =>
  liveNotificationMessageSchema.safeParse(data)
