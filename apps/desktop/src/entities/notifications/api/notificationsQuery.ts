import { queryOptions } from '@tanstack/react-query'
import { z } from 'zod'
import { apiClient } from '@/shared/api/apiClient'
import { parseResult } from '@/shared/api/parseResult'

/** How many notifications the screen loads; the header badge uses the same request. */
const NOTIFICATIONS_LIMIT = 50

/** How often the unread badge refreshes. */
const NOTIFICATIONS_REFRESH_MS = 60_000

const notificationSchema = z.object({
  id: z.string(),
  type: z.string(),
  title: z.string(),
  body: z.string().nullish(),
  /** Per type: actor (`actorUsername`), friend request (`requestId`) or release (`trackId`, `albumId`). */
  payload: z.record(z.string(), z.unknown()).nullish(),
  readAt: z.string().nullish(),
  createdAt: z.string(),
})

export type Notification = z.infer<typeof notificationSchema>

const notificationsSchema = z.object({
  data: z.array(notificationSchema),
  unread: z.number(),
})

/** The listener's notifications, newest first, with the unread count. */
export const notificationsQuery = queryOptions({
  queryKey: ['notifications'] as const,
  queryFn: async () => {
    const result = await apiClient.GET('/api/v1/me/notifications', {
      params: { query: { page: 1, limit: NOTIFICATIONS_LIMIT } },
    })
    return parseResult(result, notificationsSchema)
  },
  refetchInterval: NOTIFICATIONS_REFRESH_MS,
})
