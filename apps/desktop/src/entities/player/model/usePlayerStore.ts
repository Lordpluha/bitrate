import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'
import { indexAfterEnd, nextIndex, previousIndex } from './queueNavigation'
import { linearOrder, shuffleOrder } from './shuffleOrder'
import type { PlaybackContext, PlayerTrack, RepeatMode } from './types'

export type PlayerStatus = 'idle' | 'loading' | 'playing' | 'paused' | 'error'

export type PlayTracksInput = {
  tracks: PlayerTrack[]
  startIndex: number
  context: PlaybackContext
}

export type PlayerState = {
  /** The queue in its listed order. */
  tracks: PlayerTrack[]
  /** Play order: indexes into `tracks` (shuffled or linear). */
  order: number[]
  /** Where in `order` playback is. */
  position: number
  context: PlaybackContext | null
  repeat: RepeatMode
  shuffle: boolean
  /** Bumped on every new play; part of the element's play key. */
  sequence: number
  status: PlayerStatus
  playTracks: (input: PlayTracksInput) => void
  next: () => void
  previous: () => void
  trackEnded: () => void
  toggleShuffle: () => void
  cycleRepeat: () => void
  addToQueue: (track: PlayerTrack) => void
  playNext: (track: PlayerTrack) => void
  removeAt: (orderPosition: number) => void
  /** Plays the track at a slot of the play order now, as a new play. */
  skipTo: (orderPosition: number) => void
  /** Drops everything after the current track; what plays now keeps playing. */
  clearUpNext: () => void
  setStatus: (status: PlayerStatus) => void
}

const NEXT_REPEAT: Record<RepeatMode, RepeatMode> = { off: 'all', all: 'one', one: 'off' }

/** The listener's queue and modes; the `<bitrate-player>` element does the playing. */
export const usePlayerStore = create<PlayerState>()(
  persist(
    (set, get) => {
      const goTo = (position: number | null) => {
        if (position === null) return set({ status: 'paused' })
        set((state) => ({ position, sequence: state.sequence + 1 }))
      }
      const step = () => {
        const { order, position, repeat } = get()
        return { length: order.length, index: position, repeat }
      }

      return {
        tracks: [],
        order: [],
        position: 0,
        context: null,
        repeat: 'off',
        shuffle: false,
        sequence: 0,
        status: 'idle',
        playTracks: ({ tracks, startIndex, context }) =>
          set((state) => ({
            tracks,
            context,
            order: state.shuffle
              ? shuffleOrder(tracks.length, startIndex)
              : linearOrder(tracks.length),
            position: state.shuffle ? 0 : startIndex,
            sequence: state.sequence + 1,
            status: 'loading',
          })),
        next: () => goTo(nextIndex(step())),
        previous: () => goTo(previousIndex(step())),
        trackEnded: () => goTo(indexAfterEnd(step())),
        toggleShuffle: () =>
          set(({ shuffle, tracks, order, position }) => {
            const current = order[position] ?? 0
            return shuffle
              ? { shuffle: false, order: linearOrder(tracks.length), position: current }
              : { shuffle: true, order: shuffleOrder(tracks.length, current), position: 0 }
          }),
        cycleRepeat: () => set(({ repeat }) => ({ repeat: NEXT_REPEAT[repeat] })),
        addToQueue: (track) =>
          set(({ tracks, order }) => ({
            tracks: [...tracks, track],
            order: [...order, tracks.length],
          })),
        playNext: (track) =>
          set(({ tracks, order, position }) => ({
            tracks: [...tracks, track],
            order: [...order.slice(0, position + 1), tracks.length, ...order.slice(position + 1)],
          })),
        removeAt: (orderPosition) =>
          set(({ order, position }) => {
            if (orderPosition === position) return {}
            return {
              order: order.filter((_, index) => index !== orderPosition),
              position: orderPosition < position ? position - 1 : position,
            }
          }),
        skipTo: (orderPosition) => {
          if (orderPosition < 0 || orderPosition >= get().order.length) return
          goTo(orderPosition)
        },
        clearUpNext: () =>
          set(({ tracks, order, position }) => {
            const current = order[position]
            const track = current === undefined ? undefined : tracks[current]
            return track ? { tracks: [track], order: [0], position: 0 } : {}
          }),
        setStatus: (status) => set({ status }),
      }
    },
    {
      name: 'bitrate-player',
      storage: createJSONStorage(() => localStorage),
      /* The queue and modes survive a restart; what was playing resumes paused. */
      partialize: ({ tracks, order, position, context, repeat, shuffle, sequence }) => ({
        tracks,
        order,
        position,
        context,
        repeat,
        shuffle,
        sequence,
      }),
    },
  ),
)
