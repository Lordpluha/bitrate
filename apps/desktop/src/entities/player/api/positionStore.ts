import type { BitratePlayerPositionStore } from '@bitrate/player/contract'

const PREFIX = 'bitrate-position:'

/**
 * Where each play stopped, so restarting the app resumes the track mid-way. Kept in
 * `localStorage`: a desktop app is expected to remember across launches, not just reloads.
 */
export const positionStore: BitratePlayerPositionStore = {
  save: (key, seconds) => localStorage.setItem(`${PREFIX}${key}`, String(Math.floor(seconds))),
  restore: (key) => {
    const value = Number(localStorage.getItem(`${PREFIX}${key}`))
    return Number.isFinite(value) && value > 0 ? value : null
  },
  remove: (key) => localStorage.removeItem(`${PREFIX}${key}`),
}
