import { act } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const { showApiErrorToast } = vi.hoisted(() => ({
  showApiErrorToast: vi.fn(),
}))
vi.mock('@/shared/api/feedback', () => ({ showApiErrorToast }))

import {
  createTrack,
  emit,
  renderPlayer,
  startPlaylist,
} from './__tests__/useStreamingPlayer.fixtures'
import { usePlayerElementStore } from './playerElementStore'
import { usePlayerStore } from './playerStore'

const store = () => usePlayerStore.getState()

describe('useStreamingPlayer element lifecycle', () => {
  beforeEach(() => {
    store().reset()
    usePlayerElementStore.getState().setElement(null)
    showApiErrorToast.mockReset()
  })

  it('leaves an element without a track alone', () => {
    const { element } = renderPlayer()

    emit(element, 'play')

    expect(element.play).not.toHaveBeenCalled()
    expect(element.pause).not.toHaveBeenCalled()
    expect(store().isPlaying).toBe(false)
  })

  it('pauses when a standalone track ends with nothing after it', () => {
    const { element } = renderPlayer()
    act(() => store().play(createTrack('solo')))

    emit(element, 'ended', { key: element.source?.key })

    expect(store().isPlaying).toBe(false)
    expect(store().currentTrack?.id).toBe('solo')
  })

  it('rewinds the store when a repeat-one play restarts', () => {
    const { element } = renderPlayer()
    startPlaylist()
    act(() => {
      store().setRepeatMode('one')
      store().setCurrentTime(90)
    })

    emit(element, 'ended', { key: element.source?.key })

    expect(store().currentTime).toBe(0)
  })

  it('exposes the store navigation', () => {
    const { result } = renderPlayer()
    startPlaylist()

    act(() => result.current.changeTrack('next'))

    expect(store().currentTrack?.id).toBe('b')
  })

  it('stops listening to the element after unmount', () => {
    const { element, unmount } = renderPlayer()
    startPlaylist()
    const key = element.source?.key
    act(() => store().pause())
    unmount()

    emit(element, 'play')
    expect(store().isPlaying).toBe(false)

    act(() => store().setIsPlaying(true))
    emit(element, 'pause')
    expect(store().isPlaying).toBe(true)

    emit(element, 'statechange', { currentTime: 30, duration: 200, key })
    expect(store().currentTime).toBe(0)

    emit(element, 'ended', { key })
    expect(store().currentTrack?.id).toBe('a')

    emit(element, 'error', { code: 'playback', message: 'Unable to play' })
    expect(showApiErrorToast).not.toHaveBeenCalled()
  })
})
