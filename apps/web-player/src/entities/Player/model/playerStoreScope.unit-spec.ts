import { describe, expect, it } from 'vitest'
import { first } from './__tests__/playerTracks.fixtures'
import { usePlayerStore } from './playerStore'
import { createScopedPlayerStore } from './playerStoreScope'

describe('createScopedPlayerStore', () => {
  it('starts from the given state over the player defaults', () => {
    const store = createScopedPlayerStore({
      initial: { currentTrack: first, volume: 0.9 },
    })

    expect(store.getState()).toMatchObject({
      currentTrack: first,
      isPlaying: false,
      volume: 0.9,
    })
  })

  it('keeps its state apart from the global player store', () => {
    usePlayerStore.getState().reset()
    const store = createScopedPlayerStore()

    store.getState().play(first)

    expect(store.getState().currentTrack).toBe(first)
    expect(usePlayerStore.getState().currentTrack).toBeNull()
  })
})
