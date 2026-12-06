import type { PlayerSnapshot } from '@/entities/Player/model/playerStore.types'

/** How playback goes on by itself: a station the listener started, or autoplay. */
export type ContinuationKind = 'radio' | 'autoplay'

/** The player's `currentPlaylistId` for a station or autoplay seeded by a track. */
type ContinuationPlaylistInput = { kind: ContinuationKind; seedTrackId: string }

export const continuationPlaylistId = ({
  kind,
  seedTrackId,
}: ContinuationPlaylistInput) => `${kind}:${seedTrackId}`

/** The continuation the current list belongs to, if any. */
export const continuationOf = ({
  currentPlaylistId,
}: Pick<PlayerSnapshot, 'currentPlaylistId'>): ContinuationKind | null => {
  const prefix = currentPlaylistId?.split(':', 1)[0]
  return prefix === 'radio' || prefix === 'autoplay' ? prefix : null
}

/** The track a station or autoplay was seeded by, from its `currentPlaylistId`. */
export const continuationSeedOf = ({
  currentPlaylistId,
}: Pick<PlayerSnapshot, 'currentPlaylistId'>): string | null => {
  if (!continuationOf({ currentPlaylistId })) return null
  return currentPlaylistId?.split(':').slice(1).join(':') || null
}

/** Tracks left after the current one when the next batch is fetched. */
export const REFILL_WHEN_LEFT = 2

type ContinuationInput = Pick<
  PlayerSnapshot,
  | 'currentPlaylistId'
  | 'currentTrack'
  | 'currentTrackIndex'
  | 'playlist'
  | 'queue'
  | 'repeatMode'
> & { autoplay: boolean }

/**
 * Whether to fetch more tracks now, and as what. A station refills whenever it runs low.
 * Otherwise autoplay takes over near the end of any list, when the listener's `autoplay` setting
 * is on, nothing is queued and repeat is off.
 */
export const nextContinuation = ({
  autoplay,
  currentPlaylistId,
  currentTrack,
  currentTrackIndex,
  playlist,
  queue,
  repeatMode,
}: ContinuationInput): ContinuationKind | null => {
  if (!currentTrack || currentTrackIndex < 0) return null
  if (playlist.length - 1 - currentTrackIndex > REFILL_WHEN_LEFT) return null
  if (queue.length > 0 || repeatMode !== 'off') return null
  const current = continuationOf({ currentPlaylistId })
  if (current === 'radio') return 'radio'
  return autoplay ? 'autoplay' : null
}
