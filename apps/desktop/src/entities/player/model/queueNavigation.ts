import type { RepeatMode } from './types'

/** Input for {@link nextIndex}. */
export type QueueStep = {
  /** How many tracks play in this order. */
  length: number
  index: number
  repeat: RepeatMode
}

/**
 * The index to play after `index`, or `null` when the queue has run out. `repeat: 'one'`
 * applies only when a track ends on its own (see {@link indexAfterEnd}); pressing Next always
 * moves on.
 */
export const nextIndex = ({ length, index, repeat }: QueueStep): number | null => {
  if (length === 0) return null
  if (index + 1 < length) return index + 1
  return repeat === 'all' ? 0 : null
}

/** The index to play after the current track ends by itself. */
export const indexAfterEnd = (step: QueueStep): number | null =>
  step.repeat === 'one' && step.length > 0 ? step.index : nextIndex(step)

/** The index Previous goes to: the track before, wrapping only when the queue repeats. */
export const previousIndex = ({ length, index, repeat }: QueueStep): number | null => {
  if (length === 0) return null
  if (index > 0) return index - 1
  return repeat === 'all' ? length - 1 : null
}

/** Seconds into a track after which Previous restarts it instead of going back. */
export const RESTART_THRESHOLD_SECONDS = 3
