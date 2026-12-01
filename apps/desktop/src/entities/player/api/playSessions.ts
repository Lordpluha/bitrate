import type { TrackManifest } from '@bitrate/player/contract'
import { apiClient } from '@/shared/api/apiClient'
import { unwrap } from '@/shared/api/unwrap'
import { toTrackManifest } from './toTrackManifest'

/** A playback session: the track's manifest and the token every byte request carries. */
export type PlaySession = {
  manifest: TrackManifest
  token: string
  /** Unix seconds. */
  expiresAt: number
}

/** Re-open a session this long before the API's expiry, so a long track never stalls on it. */
const EXPIRY_MARGIN_SECONDS = 30

const sessions = new Map<string, Promise<PlaySession>>()

const isFresh = (session: PlaySession) =>
  session.expiresAt - EXPIRY_MARGIN_SECONDS > Date.now() / 1000

const open = async (trackId: string): Promise<PlaySession> => {
  const result = await apiClient.POST('/api/v1/tracks/{id}/play-sessions', {
    params: { path: { id: trackId } },
    body: {},
  })
  const { manifest, token, expiresAt } = unwrap(result)
  return { manifest: toTrackManifest(manifest), token, expiresAt }
}

/**
 * The live session for a track, opening one on first use and again once it nears expiry.
 * Concurrent callers share one request. `renew` drops the cached session first (after the API
 * rejected its token).
 */
export const getPlaySession = async (trackId: string, renew = false): Promise<PlaySession> => {
  const cached = sessions.get(trackId)
  if (cached && !renew) {
    const session = await cached.catch(() => null)
    if (session && isFresh(session)) return session
  }
  const opening = open(trackId)
  sessions.set(trackId, opening)
  opening.catch(() => sessions.delete(trackId))
  return opening
}

/** Forgets every session — on sign-out, when the API revokes them anyway. */
export const clearPlaySessions = () => sessions.clear()
