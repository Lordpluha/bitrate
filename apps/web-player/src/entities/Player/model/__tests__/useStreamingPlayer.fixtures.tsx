import type {
  BitratePlayerElement,
  BitratePlayerSource,
} from '@bitrate/player/contract'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, renderHook } from '@testing-library/react'
import type { PropsWithChildren } from 'react'
import { vi } from 'vitest'
import { usePlayerStore } from '@/entities/Player/model/playerStore'
import { useStreamingPlayer } from '@/entities/Player/model/useStreamingPlayer'
import type { TrackEntity } from '@/entities/Track/models/schema/Track.entity'

/**
 * The store ↔ element binding: the store decides what plays, the element plays it and reports
 * back. The element is a scripted stand-in — its own behaviour is covered in `@bitrate/player`.
 */
export const createTrack = (id: string): TrackEntity => ({
  id,
  title: id,
  duration: 200,
  artistId: 'artist-id',
  cover: '/cover.jpg',
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
  releaseDate: null,
  lyrics: null,
  processingStatus: 'READY' as const,
  processingError: null,
  processingAttempts: 0,
  processingStartedAt: null,
  processingFinishedAt: null,
  explicit: false,
  popularity: 0,
  playCount: 0,
  isrc: null,
  previewUrl: null,
  trackNumber: null,
  discNumber: 1,
  language: null,
  deletedAt: null,
  fragmentTimescale: null,
  durationTicks: null,
  publishedAt: '2026-01-01T00:00:00.000Z',
})

export type FakeElement = EventTarget & {
  streaming: unknown
  source: BitratePlayerSource | null
  next: BitratePlayerSource | null
  volume: number
  play: ReturnType<typeof vi.fn>
  pause: ReturnType<typeof vi.fn>
  seek: ReturnType<typeof vi.fn>
}

export const fakeElement = (): FakeElement =>
  Object.assign(new EventTarget(), {
    next: null,
    pause: vi.fn(),
    play: vi.fn(async () => undefined),
    seek: vi.fn(),
    source: null,
    streaming: null,
    volume: 1,
  })

export const emit = (element: FakeElement, type: string, detail?: unknown) => {
  act(() => {
    element.dispatchEvent(new CustomEvent(type, { detail }))
  })
}

/** Renders the hook without binding an element, as before the widget mounts it. */
export const renderUnboundPlayer = () => {
  const client = new QueryClient()
  const wrapper = ({ children }: PropsWithChildren) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  )
  return renderHook(() => useStreamingPlayer(), { wrapper })
}

export const renderPlayer = () => {
  const view = renderUnboundPlayer()
  const element = fakeElement()
  act(() => {
    view.result.current.bindElement(element as unknown as BitratePlayerElement)
  })
  return { element, ...view }
}

export const startPlaylist = () => {
  const tracks = ['a', 'b'].map(createTrack)
  const [first] = tracks
  if (!first) throw new Error('fixture has no tracks')
  act(() => {
    usePlayerStore.getState().playPlaylist({
      currentPlaylistId: 'p1',
      currentPlaylistName: 'Mix',
      startTrack: first,
      tracks,
    })
  })
}
