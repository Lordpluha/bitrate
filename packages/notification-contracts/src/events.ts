import { z } from 'zod'

/** Topic exchange the events are published to; an event's name is its routing key. */
export const NOTIFICATIONS_EXCHANGE = 'notifications'

/** Event names. */
export const NOTIFICATION_EVENTS = {
  USER_FOLLOWED: 'user.followed',
  FRIEND_REQUESTED: 'friend.requested',
  FRIEND_ACCEPTED: 'friend.accepted',
  TRACK_PUBLISHED: 'track.published',
  RELEASE_PUBLISHED: 'release.published',
  USER_PURGED: 'user.purged',
} as const

/** Version of the payloads below. A breaking change needs a new one (ADR-0086). */
export const NOTIFICATION_EVENTS_VERSION = 1

/** Most followers one release event carries; a producer splits longer lists into several events. */
export const MAX_FOLLOWERS_PER_EVENT = 1_000

const v = z.literal(NOTIFICATION_EVENTS_VERSION)
/** A listener or an artist, named as they were when the event happened. */
const account = z.object({ id: z.uuid(), username: z.string() })
const titled = z.object({ id: z.uuid(), title: z.string() })
/** Who gets the notification: the artist's followers, or one part of them. */
const followerIds = z.array(z.uuid()).max(MAX_FOLLOWERS_PER_EVENT)

/**
 * Payload schema of every event. Each one carries all the notification needs: the service has its
 * own database and cannot look anything up in the API's (ADR-0085).
 */
export const notificationEventSchemas = {
  /** `follower` started following the user `followingId`. */
  [NOTIFICATION_EVENTS.USER_FOLLOWED]: z.object({ v, follower: account, followingId: z.uuid() }),

  /** `sender` asked the user `receiverId` to be friends. */
  [NOTIFICATION_EVENTS.FRIEND_REQUESTED]: z.object({
    v,
    requestId: z.uuid(),
    sender: account,
    receiverId: z.uuid(),
  }),

  /** `accepter` accepted the request the user `requesterId` had sent. */
  [NOTIFICATION_EVENTS.FRIEND_ACCEPTED]: z.object({
    v,
    accepter: account,
    requesterId: z.uuid(),
  }),

  /** A track outside a release went public for the first time. */
  [NOTIFICATION_EVENTS.TRACK_PUBLISHED]: z.object({
    v,
    artist: account,
    track: titled,
    followerIds,
  }),

  /** A whole release went live as `album`. */
  [NOTIFICATION_EVENTS.RELEASE_PUBLISHED]: z.object({
    v,
    artist: account,
    album: titled,
    followerIds,
    /** Older clients link the notification to a track. */
    firstTrack: titled,
    /** The artist's message to followers; absent unless it was approved before going live. */
    followerMessage: z.object({ text: z.string(), aiGenerated: z.boolean() }).optional(),
  }),

  /** The account was deleted for good, and its data has to go too (ADR-0085). */
  [NOTIFICATION_EVENTS.USER_PURGED]: z.object({ v, userId: z.uuid() }),
}

export type NotificationEventName = keyof typeof notificationEventSchemas

/** Payload of one event, for example `NotificationEvent<'user.followed'>`. */
export type NotificationEvent<Name extends NotificationEventName> = z.infer<
  (typeof notificationEventSchemas)[Name]
>

/** What a producer is given to publish: the payload without the version it adds itself. */
export type NotificationEventInput<Name extends NotificationEventName> = Omit<
  NotificationEvent<Name>,
  'v'
>
