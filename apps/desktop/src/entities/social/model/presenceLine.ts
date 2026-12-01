import type { Friend } from '@/shared/api/schemas/social'

/**
 * The status line under a friend's name, as a translation key: with the track they are
 * playing, or with `since` — the time the caller turns into "12 min" or "2 hours ago".
 */
export type PresenceLine =
  | {
      key: 'social.friends.listeningTo'
      params: { title: string; artist: string }
    }
  | { key: 'social.friends.statusAway' | 'social.friends.lastSeen'; since: string }
  | {
      key:
        | 'social.friends.statusOnline'
        | 'social.friends.statusAwayNow'
        | 'social.friends.statusOffline'
    }

/** What a friend is doing: listening, online, away for a while, or when they were last seen. */
export const presenceLine = ({ presence }: Friend): PresenceLine => {
  const { status, lastActiveAt, nowPlaying } = presence
  if (nowPlaying) {
    return {
      key: 'social.friends.listeningTo',
      params: { title: nowPlaying.title, artist: nowPlaying.artist.username },
    }
  }
  if (status === 'online') return { key: 'social.friends.statusOnline' }
  if (status === 'away') {
    return lastActiveAt
      ? { key: 'social.friends.statusAway', since: lastActiveAt }
      : { key: 'social.friends.statusAwayNow' }
  }
  return lastActiveAt
    ? { key: 'social.friends.lastSeen', since: lastActiveAt }
    : { key: 'social.friends.statusOffline' }
}
