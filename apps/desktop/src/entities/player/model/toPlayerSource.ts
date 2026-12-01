import type { BitratePlayerSource } from '@bitrate/player/contract'
import type { PlayerTrack } from './types'

/** The element's source for one play of a track. */
export const toPlayerSource = (
  key: string | null,
  track: PlayerTrack | null,
): BitratePlayerSource | null =>
  key && track ? { key, trackId: track.id, duration: track.duration || undefined } : null
