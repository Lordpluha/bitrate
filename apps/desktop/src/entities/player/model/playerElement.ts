/** The slice of `<bitrate-player>` the host drives directly. */
export type PlayerElementHandle = {
  play: () => Promise<void> | void
  pause: () => void
  seek: (seconds: number) => void
}

let element: PlayerElementHandle | null = null

/** Registers the one element that plays (the player bar mounts it); `null` on unmount. */
export const registerPlayerElement = (handle: PlayerElementHandle | null) => {
  element = handle
}

/** The playing element, when one is mounted. */
export const getPlayerElement = () => element
