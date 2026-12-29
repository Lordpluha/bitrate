import type { Prisma } from '@prisma/client'
import { prismaMock, resetPrismaMock } from '@test/mocks'
import { mockDeep, mockReset } from 'jest-mock-extended'
import { ReleaseCreditsService } from './release-credits.service'

export const OWNER = '019a0000-0000-7000-8000-000000000001'
export const ID = '019a0000-0000-7000-8000-000000000002'
export const CONTRIBUTOR = '019a0000-0000-7000-8000-000000000003'
export const OTHER_CONTRIBUTOR = '019a0000-0000-7000-8000-000000000004'
export const VERSION = { expectedUpdatedAt: '2026-11-09T10:00:00.000Z' }
export const LOCKED = { id: ID, title: 'Locked draft' }

/** A credit as the API returns it. */
export const PARTICIPANT = { id: CONTRIBUTOR, displayName: 'Mira', roles: ['PERFORMER'] }

/** The same credit with columns the wire shape must never expose. */
export const PARTICIPANT_ROW = { ...PARTICIPANT, releaseId: ID, artistId: OWNER }

/** A credits service over a mocked transaction client whose draft lock succeeds. */
export function createReleaseCreditsHarness() {
  const tx = mockDeep<Prisma.TransactionClient>()
  resetPrismaMock()
  mockReset(tx)
  prismaMock.$transaction.mockImplementation(async (callback) => {
    if (typeof callback !== 'function') throw new Error('Expected transaction')
    return await callback(tx)
  })
  tx.release.updateManyAndReturn.mockResolvedValue([LOCKED] as never)
  const service = new ReleaseCreditsService(prismaMock)
  return { tx, service }
}

/** The `data` the draft lock wrote, as the first `updateManyAndReturn` call received it. */
export function lockData(tx: ReturnType<typeof createReleaseCreditsHarness>['tx']) {
  const [args] = tx.release.updateManyAndReturn.mock.calls[0] ?? []
  return (args?.data ?? {}) as Record<string, unknown>
}
