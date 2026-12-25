import type { ArtistSession } from '../model/session'

export const sessionsArtistId = 'artist-1'
export const sessionsKey = ['releases', sessionsArtistId, 'sessions'] as const
export const otherArtistSessionsKey = ['releases', 'artist-2', 'sessions']

export const otherSessionId = '019a0000-0000-7000-8000-000000000401'

/** Two signed-in devices as the API lists them, the current one first. */
export const savedSessions: ArtistSession[] = [
  {
    id: '019a0000-0000-7000-8000-000000000400',
    userAgent: 'Mozilla/5.0 (X11; Linux x86_64) Firefox/130.0',
    createdAt: '2026-10-01T10:00:00.000Z',
    lastUsedAt: '2026-10-05T14:50:30.000Z',
    expiresAt: '2026-11-01T10:00:00.000Z',
    current: true,
  },
  {
    id: otherSessionId,
    userAgent: null,
    createdAt: '2026-09-01T10:00:00.000Z',
    lastUsedAt: null,
    expiresAt: '2026-10-31T10:00:00.000Z',
    current: false,
  },
]
