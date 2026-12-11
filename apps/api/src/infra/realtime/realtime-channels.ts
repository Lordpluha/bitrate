/**
 * Redis pub/sub channels for live updates, one per recipient. Any process may publish (API,
 * admin-api, queue consumers); the process holding the open stream delivers it.
 */
export const REALTIME_CHANNELS = {
  /** A listener's stored notifications: new rows and unread-count changes. */
  userNotifications: (userId: string) => `realtime:user:${userId}:notifications`,
  /** An artist's derived notification feed: something it is built from changed. */
  artistFeed: (artistId: string) => `realtime:artist:${artistId}:feed`,
} as const
