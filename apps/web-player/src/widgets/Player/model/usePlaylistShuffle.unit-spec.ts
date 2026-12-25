import type { PlayerTrack } from '@entities/Player'
import { act, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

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
const playlist = [a, b, c, d]

const base: Props = {
  currentQueueId: null,
  currentTrack: a,
  isShuffled: false,
  playlist,
}

const renderShuffle = (props: Props = base) =>
  renderHook((p: Props) => usePlaylistShuffle(p), { initialProps: props })

const toggle = (result: { current: () => void }) =>
  act(() => {
    result.current()
  })

const sentIds = (call = 0) =>
  idsOf(h.state.setPlaylistTracks.mock.calls[call]?.[0])

describe('usePlaylistShuffle', () => {
  beforeEach(() => {
    h.state.setPlaylistTracks.mockReset()
    h.state.setShuffleEnabled.mockReset()
    vi.spyOn(Math, 'random').mockReturnValue(0.99)
  })
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('keeps the current track first and shuffles only the rest', () => {
    vi.spyOn(Math, 'random')
      .mockReturnValueOnce(0)
      .mockReturnValueOnce(0.5)
      .mockReturnValue(0.99)
    const { result } = renderShuffle()

    toggle(result)

    expect(sentIds()).toEqual(['a', 'd', 'c', 'b'])
    expect(h.state.setShuffleEnabled).toHaveBeenCalledWith(true)
  })

  it('draws a fresh position for every remaining track', () => {
    vi.spyOn(Math, 'random').mockReturnValue(0)
    const { result } = renderShuffle()

    toggle(result)

    expect(sentIds()).toEqual(['a', 'c', 'd', 'b'])
  })

  it('leaves the order alone when every draw lands on the same slot', () => {
    const { result } = renderShuffle()

    toggle(result)

    expect(sentIds()).toEqual(['a', 'b', 'c', 'd'])
  })

  it('shuffles a two-track playlist rather than only flipping the flag', () => {
    const { result } = renderShuffle({
      ...base,
      playlist: [a, b],
    })

    toggle(result)

    expect(sentIds()).toEqual(['a', 'b'])
    expect(h.state.setShuffleEnabled).toHaveBeenCalledWith(true)
  })

  it('only flips the flag for a single-track playlist', () => {
    const single = [a]
    const { result, rerender } = renderShuffle({ ...base, playlist: single })

    toggle(result)
    expect(h.state.setShuffleEnabled).toHaveBeenLastCalledWith(true)

    rerender({ ...base, playlist: single, isShuffled: true })
    toggle(result)

    expect(h.state.setShuffleEnabled).toHaveBeenLastCalledWith(false)
    expect(h.state.setPlaylistTracks).not.toHaveBeenCalled()
  })

  it.each<[string, Partial<Props>]>([
    ['nothing is playing', { currentTrack: null }],
    ['a queue track is playing', { currentQueueId: 'queue-1' }],
    ['the track is not in the playlist', { playlist: [b, c, d] }],
  ])('does nothing when %s', (_, overrides) => {
    const { result } = renderShuffle({ ...base, ...overrides })

    toggle(result)

    expect(h.state.setPlaylistTracks).not.toHaveBeenCalled()
    expect(h.state.setShuffleEnabled).not.toHaveBeenCalled()
  })

  it('uses the latest current track when the props change', () => {
    const { result, rerender } = renderShuffle()
    rerender({ ...base, currentTrack: c })

    toggle(result)

    expect(sentIds()).toEqual(['c', 'a', 'b', 'd'])
  })
})
