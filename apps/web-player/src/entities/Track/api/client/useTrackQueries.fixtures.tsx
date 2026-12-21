import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import type { PropsWithChildren } from 'react'

/** A track as the API sends it; valid for `trackResponseSchema`. */
export const apiTrack = (id: string) => ({
  artistId: 'artist-1',
  cover: null,
  createdAt: '2026-01-01T00:00:00.000Z',
  deletedAt: null,
  discNumber: 1,
  duration: 120,
  durationTicks: null,
  explicit: false,
  fragmentTimescale: null,
  id,
  isrc: null,
  language: null,
  lyrics: null,
  playCount: 0,
  popularity: 0,
  previewUrl: null,
  processingAttempts: 0,
  processingError: null,
  processingFinishedAt: null,
  processingStartedAt: null,
  processingStatus: 'READY',
  publishedAt: '2026-01-01T00:00:00.000Z',
  releaseDate: null,
  title: `Song ${id}`,
  trackNumber: null,
  updatedAt: '2026-01-01T00:00:00.000Z',
})

export type ApiTrack = ReturnType<typeof apiTrack>

export const ok = (data: unknown) => ({
  data,
  response: { ok: true, status: 200 },
})

/** A refused request that still carries a parseable body. */
export const refused = (data: unknown) => ({
  data,
  response: { ok: false, status: 503 },
})

export const page = (ids: string[], pageNumber: number, total: number) => ({
  data: ids.map(apiTrack),
  limit: 100,
  page: pageNumber,
  total,
})

export const createWrapper = () => {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })
  const wrapper = ({ children }: PropsWithChildren) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  )
  return { client, wrapper }
}
