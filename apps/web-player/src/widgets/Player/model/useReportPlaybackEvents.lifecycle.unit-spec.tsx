import type { PlaybackEventBody } from '@entities/PlaybackEvent'
import { renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

type PostInput = { body: PlaybackEventBody; keepalive?: boolean }

const postPlaybackEvent = vi.hoisted(() =>
  vi.fn<(input: PostInput) => Promise<void>>(async () => undefined),
)

vi.mock('@entities/PlaybackEvent', async (importOriginal) => ({
  ...(await importOriginal<Record<string, unknown>>()),
  postPlaybackEvent,
}))

import { useReportPlaybackEvents } from './useReportPlaybackEvents'

const TRACK_A = '0199aee0-0000-7000-8000-00000000000a'

type Props = Parameters<typeof useReportPlaybackEvents>[0]

const base: Props = {
  trackId: TRACK_A,
  playbackSequence: 1,
  currentPlaylistId: null,
  currentTime: 0,
  duration: 200,
  isPlaying: true,
}

const renderReport = (props: Props = base) =>
  renderHook((p: Props) => useReportPlaybackEvents(p), { initialProps: props })

describe('useReportPlaybackEvents lifecycle', () => {
  beforeEach(() => {
    postPlaybackEvent.mockClear()
    vi.useFakeTimers({
      now: new Date('2026-11-23T10:00:00.000Z'),
      toFake: ['Date'],
    })
  })
  afterEach(() => {
    vi.useRealTimers()
  })

  it('reports the play in progress as stopped when the player unmounts', () => {
    const { rerender, unmount } = renderReport()
    for (let tick = 1; tick <= 8; tick += 1)
      rerender({ ...base, currentTime: tick / 4 })

    unmount()

    expect(postPlaybackEvent).toHaveBeenCalledOnce()
    expect(postPlaybackEvent.mock.calls[0]?.[0]).toEqual({
      body: expect.objectContaining({ endReason: 'STOPPED', listenedMs: 2000 }),
      keepalive: true,
    })
  })

  it('keeps ticking quietly while no track is loaded', () => {
    const idle = { ...base, trackId: undefined }
    const { rerender, unmount } = renderReport(idle)

    expect(() => {
      rerender({ ...idle, currentTime: 1 })
      rerender({ ...idle, currentTime: 2, isPlaying: false })
    }).not.toThrow()
    unmount()

    expect(postPlaybackEvent).not.toHaveBeenCalled()
  })
})
