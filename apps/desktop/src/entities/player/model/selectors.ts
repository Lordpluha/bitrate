import { playKey } from './playKey'
import type { PlayerState } from './usePlayerStore'
import type { PlayerTrack } from './types'

/** The track at the current play position, if the queue has one. */
export const selectCurrentTrack = ({ tracks, order, position }: PlayerState): PlayerTrack | null =>
  tracks[order[position] ?? -1] ?? null

/** The track that plays after the current one ends, honouring repeat. */
export const selectNextTrack = ({
  tracks,
  order,
  position,
  repeat,
}: PlayerState): PlayerTrack | null => {
  if (repeat === 'one') return tracks[order[position] ?? -1] ?? null
  const nextPosition = position + 1 < order.length ? position + 1 : repeat === 'all' ? 0 : -1
  return tracks[order[nextPosition] ?? -1] ?? null
}

/** The current play's key for the element. */
export const selectCurrentKey = (state: PlayerState): string | null => {
  const track = selectCurrentTrack(state)
  return track ? playKey(state.sequence, track.id) : null
}

/** The key the next play will have once the queue advances. */
export const selectNextKey = (state: PlayerState): string | null => {
  const track = selectNextTrack(state)
  return track ? playKey(state.sequence + 1, track.id) : null
}

/** The upcoming tracks after the current one, in play order. */
export const selectUpNext = ({ tracks, order, position }: PlayerState): PlayerTrack[] =>
  order.slice(position + 1).flatMap((index) => tracks[index] ?? [])
