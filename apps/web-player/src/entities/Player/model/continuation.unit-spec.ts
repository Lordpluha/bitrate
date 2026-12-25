import { beforeEach, describe, expect, it } from 'vitest'
import {
  first,
  second,
  startPlaylist,
  third,
} from './__tests__/playerTracks.fixtures'
import {
  continuationOf,
  continuationPlaylistId,
  continuationSeedOf,
  nextContinuation,
} from './continuation'
import { usePlayerStore } from './playerStore'

const snapshot = () => usePlayerStore.getState()

describe('continuePlaylist', () => {
  beforeEach(() => {
    usePlayerStore.getState().reset()
    startPlaylist()
  })

  it('appends new tracks under the new context without interrupting playback', () => {
    usePlayerStore.getState().continuePlaylist({
      currentPlaylistId: 'autoplay:seed',
      currentPlaylistName: 'Autoplay',
      tracks: [second, third],
    })

    expect(snapshot().playlist.map(({ id }) => id)).toEqual([
      first.id,
      second.id,
      third.id,
    ])
    expect(snapshot().currentPlaylistId).toBe('autoplay:seed')
    expect(snapshot().currentPlaylistName).toBe('Autoplay')
    expect(snapshot().currentTrack?.id).toBe(first.id)
    expect(snapshot().currentTrackIndex).toBe(0)
  })
})

describe('continuation ids', () => {
  it('names a station and autoplay by their seed track', () => {
    expect(continuationPlaylistId({ kind: 'radio', seedTrackId: 't1' })).toBe(
      'radio:t1',
    )
    expect(continuationOf({ currentPlaylistId: 'autoplay:t1' })).toBe(
      'autoplay',
    )
    expect(continuationOf({ currentPlaylistId: 'album:t1' })).toBeNull()
    expect(continuationOf({ currentPlaylistId: null })).toBeNull()
  })
})

describe('nextContinuation', () => {
  const tracks = [first, second, third, first]
  const base = {
    autoplay: true,
    currentPlaylistId: 'album:a1',
    currentTrack: first,
    currentTrackIndex: 1,
    playlist: tracks,
    queue: [],
    repeatMode: 'off' as const,
  }

  it('starts autoplay when two tracks are left and autoplay is on', () => {
    expect(nextContinuation(base)).toBe('autoplay')
  })

  it('waits while more than two tracks are left', () => {
    expect(nextContinuation({ ...base, currentTrackIndex: 0 })).toBeNull()
  })

  it('stays quiet when the listener turned autoplay off', () => {
    expect(nextContinuation({ ...base, autoplay: false })).toBeNull()
  })

  it('refills a station even with autoplay off', () => {
    expect(
      nextContinuation({
        ...base,
        autoplay: false,
        currentPlaylistId: 'radio:t1',
      }),
    ).toBe('radio')
  })

  it('leaves queued tracks and repeat alone', () => {
    expect(
      nextContinuation({ ...base, queue: [{ queueId: 'q', track: third }] }),
    ).toBeNull()
    expect(nextContinuation({ ...base, repeatMode: 'all' })).toBeNull()
  })

  it('does nothing without a current track', () => {
    expect(nextContinuation({ ...base, currentTrack: null })).toBeNull()
    expect(nextContinuation({ ...base, currentTrackIndex: -1 })).toBeNull()
  })
})

describe('continuationSeedOf', () => {
  it('reads the seed track of a station or autoplay', () => {
    expect(continuationSeedOf({ currentPlaylistId: 'radio:t1' })).toBe('t1')
    expect(continuationSeedOf({ currentPlaylistId: 'autoplay:t2' })).toBe('t2')
  })

  it('has no seed for an album, a playlist or nothing at all', () => {
    expect(continuationSeedOf({ currentPlaylistId: 'album:a1' })).toBeNull()
    expect(continuationSeedOf({ currentPlaylistId: 'p1' })).toBeNull()
    expect(continuationSeedOf({ currentPlaylistId: null })).toBeNull()
    expect(continuationSeedOf({ currentPlaylistId: 'radio:' })).toBeNull()
  })
})
