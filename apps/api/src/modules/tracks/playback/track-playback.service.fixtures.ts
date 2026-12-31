import type { PrismaService } from '@infra/prisma/prisma.service'
import type { StorageService } from '@infra/storage/storage.types'
import { type DeepMockProxy, mockDeep } from 'jest-mock-extended'
import type { PlaybackSessionService } from './playback-session.service'
import { TrackPlaybackService } from './track-playback.service'

/** `[startTicks, durationTicks, offset, length]`, as persisted. */
export type FragmentTuple = [number, number, number, number]

/** A stored CMAF rendition row, as `getManifest` selects it. */
export type StoredRenditionRow = {
  bitrate: number
  encrypted: boolean
  codec: string
  size: number
  initRangeStart: number
  initRangeEnd: number
  fragments: FragmentTuple[]
}

/** A track row, as `getManifest` selects it. */
export type StoredTrackRow = {
  fragmentTimescale: number | null
  durationTicks: number | null
  contentKey: { keyId: string } | null
  audioFiles: StoredRenditionRow[]
}

export const TRACK_ID = '00000000-0000-0000-0000-000000000001'
export const TIMESCALE = 48_000
/** Ten seconds at {@link TIMESCALE}. */
export const HALF_TICKS = 480_000
export const DURATION_TICKS = 2 * HALF_TICKS

/** Two contiguous ten-second fragments. */
export const REFERENCE_FRAGMENTS: FragmentTuple[] = [
  [0, HALF_TICKS, 929, 60_000],
  [HALF_TICKS, HALF_TICKS, 60_929, 60_000],
]

export const storedRendition = (
  bitrate: number,
  fragments: FragmentTuple[] = REFERENCE_FRAGMENTS,
): StoredRenditionRow => ({
  bitrate,
  encrypted: false,
  codec: 'mp4a.40.2',
  size: 130_000,
  initRangeStart: 0,
  initRangeEnd: 707,
  fragments,
})

export const storedTrack = (overrides: Partial<StoredTrackRow> = {}): StoredTrackRow => ({
  fragmentTimescale: TIMESCALE,
  durationTicks: DURATION_TICKS,
  contentKey: null,
  audioFiles: [storedRendition(128), storedRendition(320)],
  ...overrides,
})

/** The service with deep mocks of its collaborators. */
export type TrackPlaybackHarness = {
  prisma: DeepMockProxy<PrismaService>
  storage: DeepMockProxy<StorageService>
  sessions: DeepMockProxy<PlaybackSessionService>
  service: TrackPlaybackService
}

export function createTrackPlaybackHarness(): TrackPlaybackHarness {
  const prisma = mockDeep<PrismaService>()
  const storage = mockDeep<StorageService>()
  const sessions = mockDeep<PlaybackSessionService>()
  return { prisma, storage, sessions, service: new TrackPlaybackService(prisma, storage, sessions) }
}
