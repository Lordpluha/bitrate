import { togglePlayback } from '@/entities/player/model/togglePlayback'
import { usePlayerStore } from '@/entities/player/model/usePlayerStore'
import type { PlaybackCommand } from './nativeEvents'

/** Applies a tray playback command to the same queue and element the on-screen controls use. */
export const runPlaybackCommand = (command: PlaybackCommand) => {
  const player = usePlayerStore.getState()
  if (player.tracks.length === 0) return

  if (command === 'toggle') togglePlayback()
  else if (command === 'next') player.next()
  else player.previous()
}
