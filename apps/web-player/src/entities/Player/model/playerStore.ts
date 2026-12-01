'use client'

import { use } from 'react'
import { useStore } from 'zustand'
import { createPersistedStore, registerStoreReset } from '@/shared/store'
import { createPlayerState } from './playerStore.actions'
import type { PlayerState } from './playerStore.types'
import { PlayerStoreScope } from './playerStoreScope'

export type {
  PlayerSnapshot,
  PlayerState,
  PlayerTrack,
  RepeatMode,
} from './playerStore.types'
export {
  type PlaybackTransition,
  resolvePlaybackTransition,
} from './playerStore.utils'

const globalPlayerStore = createPersistedStore<PlayerState>({
  initializer: createPlayerState,
  name: 'player',
})

/** Reads the nearest `PlayerStoreScope`'s store, or the listener's global player store. */
function useScopedPlayerStore<T>(selector: (state: PlayerState) => T): T {
  return useStore(use(PlayerStoreScope) ?? globalPlayerStore, selector)
}

/**
 * The player store. As a hook it honours `PlayerStoreScope`; its static methods (`getState`,
 * `setState`, `subscribe`) always address the global store the real player runs on.
 */
export const usePlayerStore = Object.assign(useScopedPlayerStore, {
  getInitialState: globalPlayerStore.getInitialState,
  getState: globalPlayerStore.getState,
  setState: globalPlayerStore.setState,
  subscribe: globalPlayerStore.subscribe,
})

registerStoreReset({ reset: () => usePlayerStore.getState().reset() })

export const selectMusicPlayer = (state: PlayerState) => state
export const selectCurrentTrack = (state: PlayerState) => state.currentTrack
export const selectCurrentTrackIndex = (state: PlayerState) =>
  state.currentTrackIndex
export const selectPlaylist = (state: PlayerState) => state.playlist
export const selectCurrentPlaylistId = (state: PlayerState) =>
  state.currentPlaylistId
export const selectCurrentPlaylistName = (state: PlayerState) =>
  state.currentPlaylistName
export const selectCurrentQueueId = (state: PlayerState) => state.currentQueueId
export const selectIsPlaying = (state: PlayerState) => state.isPlaying
export const selectPlaybackSequence = (state: PlayerState) =>
  state.playbackSequence
export const selectRepeatMode = (state: PlayerState) => state.repeatMode
export const selectQueue = (state: PlayerState) => state.queue
export const selectVolume = (state: PlayerState) => state.volume
