import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { PlayerTrack } from '@/entities/player/model/types'
import { usePlayerStore } from '@/entities/player/model/usePlayerStore'
import { runPlaybackCommand } from './runPlaybackCommand'

const togglePlayback = vi.hoisted(() => vi.fn<() => void>())
vi.mock('@/entities/player/model/togglePlayback', () => ({ togglePlayback }))

const initial = usePlayerStore.getState()

const track: PlayerTrack = {
  id: 't1',
  title: 'Night Drive',
  artists: [],
  coverUrl: null,
  duration: 180,
  albumId: null,
}

const next = vi.fn<() => void>()
const previous = vi.fn<() => void>()

const withQueue = (tracks: PlayerTrack[]) => usePlayerStore.setState({ tracks, next, previous })

beforeEach(() => {
  usePlayerStore.setState(initial, true)
})

afterEach(() => {
  vi.clearAllMocks()
})

describe('runPlaybackCommand', () => {
  it('toggles playback only', () => {
    withQueue([track])
    runPlaybackCommand('toggle')
    expect(togglePlayback).toHaveBeenCalledOnce()
    expect(next).not.toHaveBeenCalled()
    expect(previous).not.toHaveBeenCalled()
  })

  it('skips to the next track only', () => {
    withQueue([track])
    runPlaybackCommand('next')
    expect(next).toHaveBeenCalledOnce()
    expect(togglePlayback).not.toHaveBeenCalled()
    expect(previous).not.toHaveBeenCalled()
  })

  it('goes back to the previous track only', () => {
    withQueue([track])
    runPlaybackCommand('previous')
    expect(previous).toHaveBeenCalledOnce()
    expect(togglePlayback).not.toHaveBeenCalled()
    expect(next).not.toHaveBeenCalled()
  })

  it('ignores every command while the queue is empty', () => {
    withQueue([])
    runPlaybackCommand('toggle')
    runPlaybackCommand('next')
    runPlaybackCommand('previous')
    expect(togglePlayback).not.toHaveBeenCalled()
    expect(next).not.toHaveBeenCalled()
    expect(previous).not.toHaveBeenCalled()
  })
})
