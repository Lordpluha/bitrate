import { renderHook } from '@testing-library/react'
import type { ReactNode } from 'react'
import { describe, expect, it, vi } from 'vitest'
import {
  NowPlayingContext,
  type NowPlayingControls,
  type NowPlayingStatus,
  PlaybackTimeContext,
  useIsPlaying,
  useNowPlaying,
  usePlaybackTime,
} from './nowPlaying'

const controls = (
  key: string | null,
  status: NowPlayingStatus,
): NowPlayingControls => ({
  current: key === null ? null : { key, title: 'Song', resolve: vi.fn() },
  status,
  error: null,
  volume: 1,
  muted: false,
  toggle: vi.fn(),
  seek: vi.fn(),
  setVolume: vi.fn(),
  toggleMute: vi.fn(),
  close: vi.fn(),
})

const withControls =
  (value: NowPlayingControls) =>
  ({ children }: { children: ReactNode }) => (
    <NowPlayingContext.Provider value={value}>
      {children}
    </NowPlayingContext.Provider>
  )

describe('useNowPlaying', () => {
  it('returns the provided controls', () => {
    const value = controls('a', 'playing')
    const { result } = renderHook(useNowPlaying, {
      wrapper: withControls(value),
    })
    expect(result.current).toBe(value)
  })

  it('throws outside a provider', () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined)
    expect(() => renderHook(useNowPlaying)).toThrow(
      'NowPlayingProvider is required',
    )
    vi.restoreAllMocks()
  })
})

describe('usePlaybackTime', () => {
  it('starts at zero without a provider', () => {
    const { result } = renderHook(usePlaybackTime)
    expect(result.current).toEqual({ currentTime: 0, duration: 0 })
  })

  it('reads the provided position', () => {
    const { result } = renderHook(usePlaybackTime, {
      wrapper: ({ children }: { children: ReactNode }) => (
        <PlaybackTimeContext.Provider value={{ currentTime: 3, duration: 9 }}>
          {children}
        </PlaybackTimeContext.Provider>
      ),
    })
    expect(result.current).toEqual({ currentTime: 3, duration: 9 })
  })
})

describe('useIsPlaying', () => {
  it.each<[string, string | null, NowPlayingStatus, boolean, boolean]>([
    ['the current recording while playing', 'a', 'playing', true, true],
    ['the current recording while paused', 'a', 'paused', true, false],
    ['another recording while playing', 'b', 'playing', false, false],
    ['another recording while paused', 'b', 'paused', false, false],
    ['nothing held by the player', null, 'idle', false, false],
  ])('reports %s', (_case, key, status, isCurrent, playing) => {
    const { result } = renderHook(() => useIsPlaying('a'), {
      wrapper: withControls(controls(key, status)),
    })
    expect(result.current).toEqual({ isCurrent, playing })
  })
})
