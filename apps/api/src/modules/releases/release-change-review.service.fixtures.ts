import { Readable } from 'node:stream'
import type { StorageService } from '@infra/storage/storage.types'
import type { AlbumsService } from '@modules/albums/albums.service'
import type { ReleaseTrackService } from '@modules/tracks/ingest'
import type { Prisma } from '@prisma/client'
import { type PrismaMock, prismaMock, resetPrismaMock } from '@test/mocks'
import { type DeepMockProxy, mockDeep } from 'jest-mock-extended'
import { ReleaseChangeReviewService } from './release-change-review.service'

export const REQUEST_ID = 'request-1'
export const RELEASE_ID = 'release-1'
export const ALBUM_ID = 'album-1'
export const STAFF_ID = 'staff-1'
export const OLD_COVER = '/static/releases/covers/old-cover.jpg'
export const PENDING_COVER = 'releases/pending-covers/new-cover.png'
export const RELEASED_AT = new Date('2026-11-01T10:00:00Z')

/** The live release as `lockReleaseForChanges` reads it. */
export const live = {
  id: RELEASE_ID,
  ownerArtistId: 'artist-1',
  title: 'First light',
  cover: OLD_COVER,
  status: 'RELEASED',
  unpublishedBy: null,
  isDemo: false,
  albumId: ALBUM_ID,
  updatedAt: RELEASED_AT,
}

export const pending = {
  title: {
    id: 'change-title',
    field: 'RELEASE_TITLE',
    draftId: null,
    proposedValue: 'Second light',
  },
  cover: {
    id: 'change-cover',
    field: 'RELEASE_COVER',
    draftId: null,
    proposedValue: PENDING_COVER,
  },
  recording: {
    id: 'change-recording',
    field: 'RECORDING_TITLE',
    draftId: 'draft-1',
    proposedValue: 'Night drive (Edit)',
  },
} as const

export type ReviewHarness = {
  service: ReleaseChangeReviewService
  prisma: PrismaMock
  tx: DeepMockProxy<Prisma.TransactionClient>
  storage: DeepMockProxy<StorageService>
  albums: DeepMockProxy<AlbumsService>
  tracks: DeepMockProxy<ReleaseTrackService>
  /** Runs a decision on {@link REQUEST_ID} as {@link STAFF_ID}. */
  decide: (decisions: object[], message?: string) => Promise<string>
  /** The changes the request still has pending, as the transaction reads them. */
  stillPending: (...changes: object[]) => void
}

/** A review service over deep mocks, with a live release that accepts changes. */
export function createReviewHarness(): ReviewHarness {
  resetPrismaMock()
  const prisma = prismaMock
  const tx = mockDeep<Prisma.TransactionClient>()
  const storage = mockDeep<StorageService>()
  const albums = mockDeep<AlbumsService>()
  const tracks = mockDeep<ReleaseTrackService>()
  prisma.$transaction.mockImplementation(async (callback: unknown) =>
    (callback as (client: Prisma.TransactionClient) => unknown)(tx),
  )
  tx.releaseChangeRequest.findUnique.mockResolvedValue({
    id: REQUEST_ID,
    releaseId: RELEASE_ID,
  } as never)
  tx.$queryRaw.mockResolvedValue([live] as never)
  tx.releaseChange.count.mockResolvedValue(0)
  // An approved cover also reaches the release's own tracks; by default it has none.
  tx.releaseTrack.findMany.mockResolvedValue([])
  tx.releaseChangeRequest.update.mockResolvedValue({ id: REQUEST_ID } as never)
  prisma.releaseChange.findMany.mockResolvedValue([])
  storage.getObjectStream.mockResolvedValue({
    stream: Readable.from([Buffer.from('png')]),
    contentType: 'image/png',
  })
  const service = new ReleaseChangeReviewService(prisma, storage, albums, tracks)
  return {
    service,
    prisma,
    tx,
    storage,
    albums,
    tracks,
    decide: (decisions, message) =>
      service.decide(REQUEST_ID, STAFF_ID, { decisions, message } as never),
    stillPending: (...changes) => {
      tx.releaseChange.findMany.mockResolvedValue(changes as never)
    },
  }
}
