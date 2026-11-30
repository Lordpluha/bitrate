import { z } from 'zod'
import { trackSchema } from './catalog'
import { mediaField, publicUserSchema } from './common'

export const PRESENCE_STATUSES = ['online', 'away', 'offline'] as const

/** A friend, whether they are around, and what they are playing right now. */
export const friendSchema = z.object({
  friendsSince: z.string(),
  user: publicUserSchema,
  presence: z.object({
    status: z.enum(PRESENCE_STATUSES),
    lastActiveAt: z.string().nullish(),
    nowPlaying: z
      .object({
        id: z.string(),
        title: z.string(),
        cover: mediaField,
        artist: z.object({ id: z.string(), username: z.string() }),
      })
      .nullish(),
  }),
})

export type Friend = z.infer<typeof friendSchema>

/** A pending friend request, from the other person's side. */
export const friendRequestSchema = z.object({
  id: z.string(),
  createdAt: z.string(),
  user: publicUserSchema,
})

export type FriendRequest = z.infer<typeof friendRequestSchema>

/** What one followed listener played most recently. */
export const activitySchema = z.object({
  user: publicUserSchema,
  track: trackSchema,
  listenedAt: z.string(),
})

export type Activity = z.infer<typeof activitySchema>
