import { act } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const { showApiErrorToast } = vi.hoisted(() => ({
  showApiErrorToast: vi.fn(),
}))
vi.mock('@/shared/api/feedback', () => ({ showApiErrorToast }))

import {
  renderPlayer,
  renderUnboundPlayer,
  startPlaylist,
} from './__tests__/useStreamingPlayer.fixtures'
import { usePlayerElementStore } from './playerElementStore'
import { usePlayerStore } from './playerStore'

const store = () => usePlayerStore.getState()

describe('useStreamingPlayer controls', () => {
  beforeEach(() => {
    store().reset()
    usePlayerElementStore.getState().setElement(null)
  })

  it('ignores toggle and seeks the store only before an element is bound', () => {
    const { result } = renderUnboundPlayer()

    expect(() => act(() => result.current.togglePlayPause())).not.toThrow()
    act(() => result.current.onSeek(5))

    expect(store().currentTime).toBe(5)
  })

  it('pauses a playing element on toggle', () => {
    const { element, result } = renderPlayer()
    startPlaylist()
    element.play.mockClear()
    element.pause.mockClear()

    act(() => result.current.togglePlayPause())

    expect(element.pause).toHaveBeenCalledTimes(1)
    expect(element.play).not.toHaveBeenCalled()
  })

  it('plays a paused element on toggle', () => {
    const { element, result } = renderPlayer()
    startPlaylist()
    act(() => store().pause())
    element.play.mockClear()
    element.pause.mockClear()

    act(() => result.current.togglePlayPause())

    expect(element.play).toHaveBeenCalledTimes(1)
    expect(element.pause).not.toHaveBeenCalled()
  })

  it('does not hand the element a time it cannot seek to', () => {
    const { element, result } = renderPlayer()
    startPlaylist()

    act(() => result.current.onSeek(Number.NaN))

    expect(element.seek).not.toHaveBeenCalled()
  })
})
