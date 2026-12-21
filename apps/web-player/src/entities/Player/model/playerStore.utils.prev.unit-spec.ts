import { describe, expect, it } from 'vitest'
import { first, second, third } from './__tests__/playerTracks.fixtures'
import type { PlayerSnapshot } from './playerStore.types'
import {
  getTransitionState,
  resolvePlaybackTransition,
} from './playerStore.utils'

type TransitionState = Parameters<typeof resolvePlaybackTransition>[0]

const stateOf = (overrides: Partial<PlayerSnapshot>): TransitionState => ({
  currentQueueId: null,
  currentTrack: second,
  currentTrackIndex: 1,
  playbackSequence: 4,
  playlist: [first, second, third],
  queue: [],
  repeatMode: 'off',
  ...overrides,
})

describe('resolvePlaybackTransition backwards', () => {
  it('steps back one track and advances the playback sequence', () => {
    expect(resolvePlaybackTransition(stateOf({}), 'prev')).toEqual({
      currentQueueId: null,
      currentTrackIndex: 0,
      kind: 'track',
      playbackSequence: 5,
      queue: [],
      track: first,
    })
  })

  it('steps back without wrapping from the middle when repeat is all', () => {
    const state = stateOf({ repeatMode: 'all' })

    expect(resolvePlaybackTransition(state, 'prev')).toMatchObject({
      currentTrackIndex: 0,
      track: first,
    })
  })

  it('does not restart a repeat-one track for a backwards ending', () => {
    const state = stateOf({ repeatMode: 'one' })

    expect(resolvePlaybackTransition(state, 'prev', 'ended')).toMatchObject({
      kind: 'track',
      track: first,
    })
  })

  it('leaves the queue for later when going back', () => {
    const queued = { queueId: 'q-1', track: third }
    const state = stateOf({ queue: [queued] })

    expect(resolvePlaybackTransition(state, 'prev')).toMatchObject({
      currentQueueId: null,
      queue: [queued],
      track: first,
    })
  })
})

describe('resolvePlaybackTransition forwards', () => {
  it('advances the playback sequence for the next playlist track', () => {
    expect(resolvePlaybackTransition(stateOf({}), 'next')).toMatchObject({
      currentTrackIndex: 2,
      kind: 'track',
      playbackSequence: 5,
      track: third,
    })
  })
})

describe('getTransitionState', () => {
  it('takes the duration of the track it moves to', () => {
    const long = { ...third, duration: 180 }

    expect(
      getTransitionState({
        currentQueueId: null,
        currentTrackIndex: 2,
        kind: 'track',
        playbackSequence: 5,
        queue: [],
        track: long,
      }),
    ).toMatchObject({
      currentTime: 0,
      currentTrack: long,
      duration: 180,
      isPlaying: true,
      progress: 0,
    })
  })
})
