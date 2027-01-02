import type { PrismaService } from '@infra/prisma/prisma.service'
import type { StorageService } from '@infra/storage/storage.types'
import { jest } from '@jest/globals'
import type { Prisma } from '@prisma/client'
import { mockDeep } from 'jest-mock-extended'
import * as master from './release-master'
import { ReleaseMediaService } from './release-media.service'

export const OWNER = 'owner-1'
export const ID = '0199aee0-0000-7000-8000-000000000001'
export const TRACK = 'recording-1'
export const VERSION = { expectedUpdatedAt: '2026-11-06T10:00:01.000Z' }

/** The draft summary every successful lock returns. */
export const SUMMARY = {
  id: ID,
  title: 'New release',
  type: 'SINGLE' as const,
  status: 'DRAFT' as const,
  upc: null,
  scheduledAt: null,
  createdAt: new Date('2026-11-06T10:00:00Z'),
  updatedAt: new Date(VERSION.expectedUpdatedAt),
}

/** The master `storeReleaseMaster` reports as written to storage. */
export const STORED_MASTER = {
  key: 'master/new.wav',
  fileName: 'new.wav',
  contentType: 'audio/wav',
  sizeBytes: 128,
  sha256: 'a'.repeat(64),
  duration: 3,
  waveform: [0.5],
  embeddedGenres: ['House'],
}

/** A media service over a mocked Prisma client, transaction client and storage. */
export function createReleaseMediaHarness() {
  jest.restoreAllMocks()
  const prisma = mockDeep<PrismaService>()
  const tx = mockDeep<Prisma.TransactionClient>()
  const storage = mockDeep<StorageService>()
  prisma.$transaction.mockImplementation((operation) => {
    if (typeof operation !== 'function') throw new Error('Expected a transaction')
    return operation(tx)
  })
  prisma.artistTrackDraft.findMany.mockResolvedValue([])
  tx.artistTrackDraft.findMany.mockResolvedValue([])
  tx.release.updateManyAndReturn.mockResolvedValue([SUMMARY] as never)
  tx.release.update.mockResolvedValue(SUMMARY as never)
  tx.artistTrackDraft.count.mockResolvedValue(1)
  tx.artistTrackDraft.aggregate.mockResolvedValue({ _max: { position: 3 } } as never)
  tx.artistTrackDraft.findFirst.mockResolvedValue({ audioKey: null } as never)
  jest.spyOn(master, 'storeReleaseMaster').mockResolvedValue(STORED_MASTER)
  const service = new ReleaseMediaService(prisma, storage)
  return { prisma, tx, storage, service }
}

/** The `data` the draft lock wrote with its version bump. */
export function lockData(tx: ReturnType<typeof createReleaseMediaHarness>['tx']) {
  return tx.release.updateManyAndReturn.mock.calls[0]?.[0]?.data
}
