import type { TrackEntity } from '@entities/Track'
import type { Translate } from '@shared/i18n'
import type { ArtistAlbum } from './artist.types'

/** Echoes the key and its values, so a test sees what would be translated. */
export const echoTranslate: Translate = (key, values) =>
  values ? `${key}(${values.type}, ${values.year})` : key

export const createAlbum = (
  id: string,
  releaseDate: string | null,
): ArtistAlbum => ({ id, title: id, cover: null, releaseDate })

export const createSingle = (
  id: string,
  releaseDate: string | null,
): TrackEntity => ({
  id,
  title: id,
  duration: 100,
  artistId: 'artist-1',
  cover: null,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
  releaseDate,
  lyrics: null,
  processingStatus: 'READY',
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
