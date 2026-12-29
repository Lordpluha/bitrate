import { afterEach, describe, expect, it, vi } from 'vitest'
import { first, second, third } from './__tests__/playerTracks.fixtures'
import type { PlayerSnapshot } from './playerStore.types'
import {
  createQueuedTrack,
  initialPlayerState,
  resolvePlaybackTransition,
} from './playerStore.utils'

type TransitionState = Parameters<typeof resolvePlaybackTransition>[0]

const stateOf = (overrides: Partial<PlayerSnapshot>): TransitionState => ({
  currentQueueId: null,
  currentTrack: first,
  currentTrackIndex: 0,
  playbackSequence: 4,
  playlist: [first, second, third],
  queue: [],
  repeatMode: 'off',
  ...overrides,
})

describe('initialPlayerState', () => {
  it('starts with nothing selected, paused and unshuffled', () => {
    expect(initialPlayerState).toMatchObject({
      currentTrackIndex: -1,
      isPlaying: false,
      isShuffled: false,
    })
  })
})

describe('createQueuedTrack', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('builds a compact base-36 queue id around the track', () => {
    vi.spyOn(Math, 'random').mockReturnValue(0.123456789)

    const queued = createQueuedTrack(second)

    expect(queued.track).toBe(second)
    expect(queued.queueId).toMatch(/^q-[0-9a-z]+-[0-9a-z]{1,6}$/)
  })
})

describe('resolvePlaybackTransition from the playlist context', () => {
  it('keeps the cursor of a track that appears twice in the playlist', () => {
    const state = stateOf({
      currentTrackIndex: 2,
      playlist: [first, second, first],
      repeatMode: 'all',
    })

    expect(resolvePlaybackTransition(state, 'next')).toMatchObject({
      currentTrackIndex: 0,
      kind: 'track',
      playbackSequence: 5,
      track: first,
    })
  })

  it('locates the current track when the cursor points elsewhere', () => {
    const state = stateOf({ currentTrackIndex: 1, playlist: [first, second] })

    expect(resolvePlaybackTransition(state, 'next')).toMatchObject({
      currentTrackIndex: 1,
      track: second,
    })
  })

  it('locates the current track when the cursor is past the playlist', () => {
    const state = stateOf({
      currentTrack: second,
      currentTrackIndex: 5,
      playlist: [first, second],
    })

    expect(resolvePlaybackTransition(state, 'next')).toEqual({ kind: 'stop' })
  })

  it('locates a current track that is not at the start of the playlist', () => {
    const state = stateOf({ currentTrack: second, currentTrackIndex: -1 })

    expect(resolvePlaybackTransition(state, 'next')).toMatchObject({
      currentTrackIndex: 2,
      track: third,
    })
  })

  it('resolves nothing for a track outside the playlist', () => {
    const outside = { ...third, id: 'outside' }
    const state = stateOf({
      currentTrack: outside,
      currentTrackIndex: -1,
      repeatMode: 'all',
    })

    expect(resolvePlaybackTransition(state, 'next')).toBeNull()
  })

  it('resolves nothing without a current track, even with a queue', () => {
    const state = stateOf({
      currentTrack: null,
      queue: [{ queueId: 'q-1', track: third }],
    })

    expect(resolvePlaybackTransition(state, 'next')).toBeNull()
  })
})

describe('resolvePlaybackTransition while a queue item plays', () => {
  const queueItem = { ...third, id: 'queued' }

  it('resolves nothing once the kept cursor is past the playlist', () => {
    const state = stateOf({
      currentQueueId: 'q-current',
      currentTrack: queueItem,
      currentTrackIndex: 2,
      playlist: [first, second],
      repeatMode: 'all',
    })

    expect(resolvePlaybackTransition(state, 'next')).toBeNull()
  })

  it('resolves nothing for a cursor far past the playlist', () => {
    const state = stateOf({
      currentQueueId: 'q-current',
      currentTrack: queueItem,
      currentTrackIndex: 5,
      playlist: [first, second],
      repeatMode: 'all',
    })

    expect(resolvePlaybackTransition(state, 'next')).toBeNull()
  })

  it('reports a negative cursor as -1 for the next queued track', () => {
    const state = stateOf({
      currentQueueId: 'q-current',
      currentTrack: queueItem,
      currentTrackIndex: -2,
      queue: [{ queueId: 'q-next', track: second }],
    })

    expect(resolvePlaybackTransition(state, 'next')).toMatchObject({
      currentQueueId: 'q-next',
      currentTrackIndex: -1,
      track: second,
    })
  })

  it('goes back to the interrupted playlist track on prev', () => {
    const state = stateOf({
      currentQueueId: 'q-current',
      currentTrack: queueItem,
      currentTrackIndex: 1,
    })

    expect(resolvePlaybackTransition(state, 'prev')).toMatchObject({
      currentQueueId: null,
      currentTrackIndex: 1,
      track: second,
    })
  })
})
