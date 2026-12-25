import { Prisma } from '@prisma/client'
import { prismaMock, resetPrismaMock } from '@test/mocks'
import { mockDeep, mockReset } from 'jest-mock-extended'
import { ReleasesService } from './releases.service'

export const OWNER = '019a0000-0000-7000-8000-000000000001'
export const ID = '019a0000-0000-7000-8000-000000000002'
export const TRACK_ID = '019a0000-0000-7000-8000-000000000003'
export const VERSION = '2026-11-09T10:00:00.000Z'
export const LOCKED_AT = new Date('2026-11-09T10:00:01.000Z')

/** A Prisma unique-constraint violation, as a duplicate UPC or ISRC raises it. */
export function uniqueViolation() {
  return new Prisma.PrismaClientKnownRequestError('Unique constraint failed', {
    code: 'P2002',
    clientVersion: 'test',
  })
}

/** A releases service over the shared Prisma mock whose transactions run on `tx`. */
export function createReleasesHarness() {
  const tx = mockDeep<Prisma.TransactionClient>()
  resetPrismaMock()
  mockReset(tx)
  prismaMock.$transaction.mockImplementation(async (callback) => {
    if (typeof callback !== 'function') throw new Error('Expected transaction')
    return await callback(tx)
  })
  const service = new ReleasesService(prismaMock)
  return { tx, prisma: prismaMock, service }
}

export type ReleasesHarness = ReturnType<typeof createReleasesHarness>
