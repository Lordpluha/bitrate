import type { BitratePlayerElement } from '@bitrate/player/contract'

type Listener = (element: BitratePlayerElement | null) => void

let element: BitratePlayerElement | null = null
const listeners = new Set<Listener>()

/**
 * Registers the one `<bitrate-player>` that plays (mounted by `PlayerHost`); `null` on unmount.
 * Mirrors in the player bar and Now Playing subscribe so they attach once it exists.
 */
export const registerPlayerElement = (next: BitratePlayerElement | null) => {
  element = next
  for (const listener of listeners) listener(next)
}

/** The playing element, when one is mounted. */
export const getPlayerElement = () => element

/** Calls `listener` now and whenever the playing element changes; returns the unsubscribe. */
export const subscribePlayerElement = (listener: Listener) => {
  listeners.add(listener)
  listener(element)
  return () => {
    listeners.delete(listener)
  }
}
