import { type PlayerState, usePlayerStore } from '@entities/Player'
import { renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  first,
  second,
} from '@/entities/Player/model/__tests__/playerTracks.fixtures'
import { usePlayerSessionPersistence } from './usePlayerSessionPersistence'

const STORAGE_KEY = 'bitrate:last-player-session'

const store = () => usePlayerStore.getState()

const storeSession = (session: object) =>
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(session))

const renderPersistence = (player: PlayerState) =>
  renderHook(({ player }) => usePlayerSessionPersistence(player, null), {
    initialProps: { player },
  })

describe('usePlayerSessionPersistence restore', () => {
  beforeEach(() => {
    window.localStorage.clear()
    store().reset()
  })
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('restores the stored session into the player when nothing is playing', () => {
    storeSession({ currentTime: 42, currentTrack: second, volume: 0.3 })

    renderPersistence(store())

    expect(store().currentTrack?.id).toBe('second')
    expect(store().currentTime).toBe(42)
    expect(store().volume).toBe(0.3)
  })

  it('leaves a playing track alone even when a session is stored', () => {
    storeSession({ currentTrack: second })

    renderPersistence({ ...store(), currentTrack: first })

    expect(store().currentTrack).toBeNull()
  })

  it('restores once playback stops after a track was playing', () => {
    const { rerender } = renderPersistence({ ...store(), currentTrack: first })
    storeSession({ currentTrack: second })

    rerender({ player: store() })

    expect(store().currentTrack?.id).toBe('second')
  })

  it('does nothing when no session is stored', () => {
    const removeItem = vi.spyOn(Storage.prototype, 'removeItem')
    const sequence = store().playbackSequence

    renderPersistence(store())

    expect(store().playbackSequence).toBe(sequence)
    expect(removeItem).not.toHaveBeenCalled()
  })

  it('ignores a stored session without a track and keeps it', () => {
    storeSession({ currentTime: 10 })
    const sequence = store().playbackSequence

    renderPersistence(store())

    expect(store().playbackSequence).toBe(sequence)
    expect(window.localStorage.getItem(STORAGE_KEY)).not.toBeNull()
  })

  it('ignores a stored track without an id', () => {
    storeSession({ currentTrack: { title: 'no id' } })
    const sequence = store().playbackSequence

    renderPersistence(store())

    expect(store().playbackSequence).toBe(sequence)
    expect(store().currentTrack).toBeNull()
  })

  it('drops a corrupted session', () => {
    window.localStorage.setItem(STORAGE_KEY, '{not json')

    renderPersistence(store())

    expect(window.localStorage.getItem(STORAGE_KEY)).toBeNull()
    expect(store().currentTrack).toBeNull()
  })
})
