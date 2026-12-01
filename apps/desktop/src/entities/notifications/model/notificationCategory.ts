/** The Notifications filter a notification falls under; `other` shows under All only. */
export type NotificationCategory = 'followers' | 'releases' | 'playlists' | 'other'

const CATEGORIES: Record<string, NotificationCategory> = {
  FOLLOW: 'followers',
  FRIEND_REQUEST: 'followers',
  FRIEND_ACCEPTED: 'followers',
  NEW_RELEASE: 'releases',
  PLAYLIST_UPDATE: 'playlists',
}

/** The filter for an API notification type; a type added later lands in `other`. */
export const notificationCategory = (type: string): NotificationCategory =>
  CATEGORIES[type] ?? 'other'
