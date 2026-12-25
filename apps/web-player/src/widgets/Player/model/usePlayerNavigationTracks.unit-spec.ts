import { act, renderHook } from '@testing-library/react'
import { beforeEach, describe, expect, it } from 'vitest'
import { usePlayerStore } from '@/entities/Player'
import {
  first,
  second,
  third,
} from '@/entities/Player/model/__tests__/playerTracks.fixtures'
import { usePlayerNavigationTracks } from './usePlayerNavigationTracks'

const playFromFirst = () =>
  usePlayerStore.getState().playPlaylist({
    currentPlaylistId: 'playlist-1',
    currentPlaylistName: 'Playlist',
    startTrack: first,
    tracks: [first, second, third],
  })

describe('usePlayerNavigationTracks', () => {
  beforeEach(() => {
    usePlayerStore.getState().reset()
  })

  it('has no neighbours while nothing plays', () => {
    const { result } = renderHook(() => usePlayerNavigationTracks())

    expect(result.current).toEqual({ nextTrack: null, previousTrack: null })
  })

  it('offers the next track but no previous one at the start without repeat', () => {
    playFromFirst()

    const { result } = renderHook(() => usePlayerNavigationTracks())

    expect(result.current).toEqual({ nextTrack: second, previousTrack: null })
  })

  it('wraps to the last track as the previous one with repeat all', () => {
    playFromFirst()
    usePlayerStore.getState().setRepeatMode('all')

    const { result } = renderHook(() => usePlayerNavigationTracks())

    expect(result.current).toEqual({ nextTrack: second, previousTrack: third })
  })

  it('offers no next track at the end of the playlist without repeat', () => {
    playFromFirst()
    const { result } = renderHook(() => usePlayerNavigationTracks())

    act(() => {
      usePlayerStore.getState().changeTrack('next')
      usePlayerStore.getState().changeTrack('next')
    })

    expect(result.current).toEqual({ nextTrack: null, previousTrack: second })
  })

  it('offers the queued track next', () => {
    playFromFirst()
    usePlayerStore.getState().addToQueue(third)

    const { result } = renderHook(() => usePlayerNavigationTracks())

    expect(result.current.nextTrack).toBe(third)
  })
})
