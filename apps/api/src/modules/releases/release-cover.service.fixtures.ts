import type { StorageService } from '@infra/storage/storage.types'
import type { Prisma } from '@prisma/client'
import { prismaMock, resetPrismaMock } from '@test/mocks'
import { mockDeep, mockReset } from 'jest-mock-extended'
import { COVER_PATH_PREFIX, ReleaseCoverService } from './release-cover.service'

export const OWNER = '019a0000-0000-7000-8000-000000000001'
export const ID = '019a0000-0000-7000-8000-000000000002'
export const VERSION = { expectedUpdatedAt: '2026-11-09T10:00:00.000Z' }
export const LOCKED = { id: ID, title: 'Locked draft' }
export const OLD_NAME = 'old-cover.png'
export const OLD_COVER = `${COVER_PATH_PREFIX}${OLD_NAME}`

/** A small in-memory PNG upload as Multer delivers it. */
export function pngFile(size = 16): Express.Multer.File {
  const buffer = Buffer.alloc(16)
  buffer.set([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])
  return { buffer, mimetype: 'image/png', size } as Express.Multer.File
}

/** A cover service over a mocked transaction client and storage. */
export function createReleaseCoverHarness() {
  const tx = mockDeep<Prisma.TransactionClient>()
  const storage = mockDeep<StorageService>()
  resetPrismaMock()
  mockReset(tx)
  mockReset(storage)
  prismaMock.$transaction.mockImplementation(async (callback) => {
    if (typeof callback !== 'function') throw new Error('Expected transaction')
    return await callback(tx)
  })
  tx.release.updateManyAndReturn.mockResolvedValue([LOCKED] as never)
  tx.release.findFirst.mockResolvedValue({ cover: OLD_COVER } as never)
  const service = new ReleaseCoverService(prismaMock, storage)
  return { tx, storage, service }
}
