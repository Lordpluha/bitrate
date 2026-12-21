import type { BitratePlayerElement } from '@bitrate/player/contract'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { registerPlayerElement } from './playerElement'
import { togglePlayback } from './togglePlayback'
import { usePlayerStore } from './usePlayerStore'

const initial = usePlayerStore.getState()

const makeElement = () => {
  const pause = vi.fn<() => void>()
  const play = vi.fn<() => Promise<void>>(() => Promise.resolve())
  const element: BitratePlayerElement = Object.assign(document.createElement('bitrate-player'), {
    pause,
    play,
  })
  return { element, pause, play }
}

beforeEach(() => {
  usePlayerStore.setState(initial, true)
})

afterEach(() => registerPlayerElement(null))

describe('togglePlayback', () => {
  it('pauses while playing', () => {
    const { element, pause, play } = makeElement()
    registerPlayerElement(element)
    usePlayerStore.getState().setStatus('playing')
    togglePlayback()
    expect(pause).toHaveBeenCalledOnce()
    expect(play).not.toHaveBeenCalled()
  })

  it('plays while paused', () => {
    const { element, pause, play } = makeElement()
    registerPlayerElement(element)
    usePlayerStore.getState().setStatus('paused')
    togglePlayback()
    expect(play).toHaveBeenCalledOnce()
    expect(pause).not.toHaveBeenCalled()
  })

  it('does nothing before an element is mounted', () => {
    usePlayerStore.getState().setStatus('playing')
    expect(() => togglePlayback()).not.toThrow()
  })
})
