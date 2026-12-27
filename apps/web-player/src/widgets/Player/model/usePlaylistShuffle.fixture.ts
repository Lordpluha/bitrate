import type { PlayerTrack } from '@entities/Player'

/** Builds a fully populated ready track; shuffle tests only care about its id. */
export const createShuffleTrack = (id: string): PlayerTrack => ({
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

/** Ids of the tracks handed to the store, in order. */
export const idsOf = (tracks: readonly PlayerTrack[] | undefined) =>
  tracks?.map((track) => track.id)
