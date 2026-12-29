import type { PlayerTrack } from '@entities/Player'
import { act, renderHook } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const h = vi.hoisted(() => ({
  state: {
    setPlaylistTracks: vi.fn<(playlist: PlayerTrack[]) => void>(),
    setShuffleEnabled: vi.fn<(isShuffled: boolean) => void>(),
  },
}))

vi.mock('@entities/Player', () => ({
  usePlayerStore: <T>(selector: (state: typeof h.state) => T) =>
    selector(h.state),
}))

import { usePlaylistShuffle } from './usePlaylistShuffle'
import { createShuffleTrack, idsOf } from './usePlaylistShuffle.fixture'

type Props = Parameters<typeof usePlaylistShuffle>[0]

const a = createShuffleTrack('a')
const b = createShuffleTrack('b')
const c = createShuffleTrack('c')
const d = createShuffleTrack('d')
const firstOrder = [a, b]
const original = [a, b, c, d]
const shuffled = [a, d, c, b]

const base: Props = {
  currentQueueId: null,
  currentTrack: a,
  isShuffled: false,
  playlist: original,
}

const renderShuffle = (props: Props) =>
  renderHook((p: Props) => usePlaylistShuffle(p), { initialProps: props })

const toggle = (result: { current: () => void }) =>
  act(() => {
    result.current()
  })

const restoredIds = () => idsOf(h.state.setPlaylistTracks.mock.lastCall?.[0])

describe('usePlaylistShuffle turning shuffle off', () => {
  beforeEach(() => {
    h.state.setPlaylistTracks.mockReset()
    h.state.setShuffleEnabled.mockReset()
  })

  it('restores the latest unshuffled order, not the shuffled one', () => {
    const { result, rerender } = renderShuffle({
      ...base,
      playlist: firstOrder,
    })
    rerender(base)
    rerender({ ...base, isShuffled: true, playlist: shuffled })

    toggle(result)

    expect(h.state.setPlaylistTracks).toHaveBeenCalledOnce()
    expect(restoredIds()).toEqual(['a', 'b', 'c', 'd'])
    expect(h.state.setShuffleEnabled).toHaveBeenCalledWith(false)
  })

  it('restores the order it shuffled from after a toggle round trip', () => {
    const { result, rerender } = renderShuffle(base)
    toggle(result)
    rerender({ ...base, isShuffled: true, playlist: shuffled })

    toggle(result)

    expect(restoredIds()).toEqual(['a', 'b', 'c', 'd'])
    expect(h.state.setShuffleEnabled).toHaveBeenLastCalledWith(false)
  })

  it('only clears the flag when no unshuffled order was ever seen', () => {
    const { result } = renderShuffle({
      ...base,
      isShuffled: true,
      playlist: shuffled,
    })

    toggle(result)

    expect(h.state.setPlaylistTracks).not.toHaveBeenCalled()
    expect(h.state.setShuffleEnabled).toHaveBeenCalledOnce()
    expect(h.state.setShuffleEnabled).toHaveBeenCalledWith(false)
  })
})
