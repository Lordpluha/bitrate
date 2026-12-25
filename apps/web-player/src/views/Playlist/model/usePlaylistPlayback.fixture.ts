import { vi } from 'vitest'

import type { TrackEntity } from '@/entities/Track'

export type PlayerMock = {
  addToQueue: ReturnType<typeof vi.fn<(track: TrackEntity) => void>>
  currentPlaylistId: string | null
  currentTrack: TrackEntity | null
  isPlaying: boolean
  isShuffled: boolean
  playPlaylist: ReturnType<typeof vi.fn<(options: unknown) => void>>
  setPlaylistTracks: ReturnType<typeof vi.fn<(tracks: TrackEntity[]) => void>>
  setShuffleEnabled: ReturnType<typeof vi.fn<(enabled: boolean) => void>>
  togglePlay: ReturnType<typeof vi.fn<() => void>>
}

export const createPlayerMock = (): PlayerMock => ({
  addToQueue: vi.fn(),
  currentPlaylistId: null,
  currentTrack: null,
  isPlaying: false,
  isShuffled: false,
  playPlaylist: vi.fn(),
  setPlaylistTracks: vi.fn(),
  setShuffleEnabled: vi.fn(),
  togglePlay: vi.fn(),
})

export const createTrack = (id: string): TrackEntity => ({
  id,
  title: `Track ${id}`,
  duration: 120,
  artistId: 'artist-id',
  cover: '/cover.jpg',
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
  releaseDate: null,
  lyrics: null,
  processingStatus: 'READY' as const,
  publishedAt: '2026-01-01T00:00:00.000Z',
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
})
