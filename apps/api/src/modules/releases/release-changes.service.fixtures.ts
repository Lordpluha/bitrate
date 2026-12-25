import type { StorageService } from '@infra/storage/storage.types'
import type { Prisma } from '@prisma/client'
import { type PrismaMock, prismaMock, resetPrismaMock } from '@test/mocks'
import { type DeepMockProxy, mockDeep } from 'jest-mock-extended'
import { ReleaseChangesService } from './release-changes.service'

export const ARTIST_ID = 'artist-1'
export const RELEASE_ID = 'release-1'
export const REQUEST_ID = 'request-1'
export const OLD_COVER = '/static/releases/covers/old-cover.jpg'
export const PENDING_COVER = 'releases/pending-covers/new-cover.png'
export const SIGNED_URL = 'https://storage.test/signed-cover'
export const CREATED_AT = new Date('2026-11-01T10:00:00Z')

/** A tiny PNG upload whose magic bytes match its declared type. */
export const coverFile = {
  fieldname: 'cover',
  originalname: 'cover.png',
  mimetype: 'image/png',
  size: 12,
  buffer: Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0x0d]),
} as Express.Multer.File

/** The live release as `lockReleaseForChanges` reads it. */
export const live = {
  id: RELEASE_ID,
  ownerArtistId: ARTIST_ID,
  title: 'First light',
  cover: OLD_COVER,
  status: 'RELEASED',
  unpublishedBy: null,
  isDemo: false,
  albumId: 'album-1',
  updatedAt: CREATED_AT,
}

/** A stored change record with the defaults of a pending title change. */
export function changeRecord(overrides: Record<string, unknown> = {}) {
  return {
    id: 'change-1',
    requestId: REQUEST_ID,
    field: 'RELEASE_TITLE',
    draftId: null,
    previousValue: 'First light',
    proposedValue: 'Second light',
    status: 'PENDING',
    reason: null,
    decidedAt: null,
    createdAt: CREATED_AT,
    ...overrides,
  }
}

/** A recording draft first published in this release and still live. */
export function liveDraft(overrides: Record<string, unknown> = {}) {
  return {
    id: 'draft-1',
    title: 'Night drive',
    sourceTrackId: null,
    publishedAs: { track: { deletedAt: null, moderationBlockedAt: null } },
    ...overrides,
  }
}

export type ChangesHarness = {
  service: ReleaseChangesService
  prisma: PrismaMock
  tx: DeepMockProxy<Prisma.TransactionClient>
  storage: DeepMockProxy<StorageService>
}

/** A changes service over deep mocks, with a live release that accepts changes. */
export function createChangesHarness(): ChangesHarness {
  resetPrismaMock()
  const prisma = prismaMock
  const tx = mockDeep<Prisma.TransactionClient>()
  const storage = mockDeep<StorageService>()
  prisma.$transaction.mockImplementation(async (callback: unknown) =>
    (callback as (client: Prisma.TransactionClient) => unknown)(tx),
  )
  tx.$queryRaw.mockResolvedValue([live] as never)
  tx.releaseChangeRequest.create.mockImplementation(((args: {
    data: { changes: { create: object[] } }
  }) =>
    Promise.resolve({
      id: REQUEST_ID,
      releaseId: RELEASE_ID,
      message: null,
      closedAt: null,
      createdAt: CREATED_AT,
      changes: args.data.changes.create.map((change, index) =>
        changeRecord({ id: `change-${index + 1}`, draftId: null, ...change }),
      ),
    })) as never)
  storage.getPresignedUrl.mockResolvedValue(SIGNED_URL)
  const service = new ReleaseChangesService(prisma, storage)
  return { service, prisma, tx, storage }
}
