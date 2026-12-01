import { getPlayerElement } from './playerElement'
import { usePlayerStore } from './usePlayerStore'

/** Play when paused, pause when playing — for the tray and keyboard shortcuts. */
export const togglePlayback = () => {
  const element = getPlayerElement()
  if (!element) return
  if (usePlayerStore.getState().status === 'playing') element.pause()
  else void element.play()
}
