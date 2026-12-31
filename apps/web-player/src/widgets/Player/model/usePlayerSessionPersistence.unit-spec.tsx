import { type PlayerState, usePlayerStore } from '@entities/Player'
import { renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  first,
  second,
} from '@/entities/Player/model/__tests__/playerTracks.fixtures'
import { usePlayerSessionPersistence } from './usePlayerSessionPersistence'

const STORAGE_KEY = 'bitrate:last-player-session'
const PERSIST_INTERVAL_MS = 5000
const START = new Date('2026-10-16T10:00:00.000Z').getTime()

type PlayerOverrides = Partial<PlayerState>

const playerWith = (overrides: PlayerOverrides): PlayerState => ({
  ...usePlayerStore.getState(),
  currentTrack: first,
  playbackSequence: 1,
  ...overrides,
})

type StoredSession = {
  currentTime: number
  currentTrack: { id: string }
  playbackSequence: number
}

const storedSession = (): StoredSession | null => {
  const raw = window.localStorage.getItem(STORAGE_KEY)
  return raw ? (JSON.parse(raw) as StoredSession) : null
}

const renderPersistence = (player: PlayerState) =>
  renderHook(
    ({ player }) => usePlayerSessionPersistence(player, 'Morning mix'),
    { initialProps: { player } },
  )

const at = (offsetMs: number) => vi.setSystemTime(START + offsetMs)

describe('usePlayerSessionPersistence persist', () => {
  beforeEach(() => {
    window.localStorage.clear()
    usePlayerStore.getState().reset()
    vi.useFakeTimers({ now: START, toFake: ['Date'] })
  })
  afterEach(() => {
    vi.useRealTimers()
  })

  it('stores the whole playback session of the current track', () => {
    renderPersistence(
      playerWith({
        currentPlaylistId: 'playlist-1',
        currentQueueId: 'q-1',
        currentTime: 12,
        currentTrackIndex: 2,
        duration: 100,
        isShuffled: true,
        playlist: [first, second],
        progress: 12,
        queue: [{ queueId: 'q-1', track: second }],
        repeatMode: 'one',
        volume: 0.7,
      }),
    )

    expect(storedSession()).toEqual(
      JSON.parse(
        JSON.stringify({
          currentPlaylistId: 'playlist-1',
          currentPlaylistName: 'Morning mix',
          currentQueueId: 'q-1',
          currentTime: 12,
          currentTrack: first,
          currentTrackIndex: 2,
          duration: 100,
          isShuffled: true,
          playbackSequence: 1,
          playlist: [first, second],
          progress: 12,
          queue: [{ queueId: 'q-1', track: second }],
          repeatMode: 'one',
          volume: 0.7,
        }),
      ),
    )
  })

  it('stores nothing while no track is loaded', () => {
    renderPersistence(playerWith({ currentTrack: null }))

    expect(storedSession()).toBeNull()
  })

  it('throttles saves of the same playback', () => {
    const { rerender } = renderPersistence(playerWith({ currentTime: 1 }))

    at(PERSIST_INTERVAL_MS - 1)
    rerender({ player: playerWith({ currentTime: 2 }) })

    expect(storedSession()?.currentTime).toBe(1)
  })

  it('saves the same playback again once the interval has passed', () => {
    const { rerender } = renderPersistence(playerWith({ currentTime: 1 }))

    at(PERSIST_INTERVAL_MS - 1)
    rerender({ player: playerWith({ currentTime: 2 }) })
    at(PERSIST_INTERVAL_MS)
    rerender({ player: playerWith({ currentTime: 3 }) })

    expect(storedSession()?.currentTime).toBe(3)
  })

  it('saves at once when the track changes within the interval', () => {
    const { rerender } = renderPersistence(playerWith({ currentTime: 1 }))

    at(1000)
    rerender({ player: playerWith({ currentTime: 0, currentTrack: second }) })

    expect(storedSession()?.currentTrack.id).toBe('second')
  })

  it('saves at once when the same track starts a new playback', () => {
    const { rerender } = renderPersistence(playerWith({ currentTime: 50 }))

    at(1000)
    rerender({ player: playerWith({ currentTime: 0, playbackSequence: 2 }) })

    expect(storedSession()).toMatchObject({
      currentTime: 0,
      playbackSequence: 2,
    })
  })

  it('restarts the interval from the latest save', () => {
    const { rerender } = renderPersistence(playerWith({ currentTime: 1 }))

    at(PERSIST_INTERVAL_MS)
    rerender({ player: playerWith({ currentTime: 2 }) })
    at(PERSIST_INTERVAL_MS + 1000)
    rerender({ player: playerWith({ currentTime: 3 }) })

    expect(storedSession()?.currentTime).toBe(2)
  })
})
