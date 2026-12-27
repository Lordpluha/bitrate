import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals'
import { ConflictException, NotFoundException } from '@nestjs/common'
import type { Prisma } from '@prisma/client'
import { type PrismaMock, prismaMock, resetPrismaMock } from '@test/mocks'
import { type DeepMockProxy, mockDeep } from 'jest-mock-extended'
import { runTakeDownTransition, type TakeDownDirection } from './run-take-down-transition'

const NOW = new Date('2026-03-01T10:00:00.000Z')
const DELETED_AT = new Date('2026-02-01T08:00:00.000Z')

type Row = { id: string; deletedAt: Date | null }

describe('runTakeDownTransition', () => {
  let prisma: PrismaMock
  let tx: DeepMockProxy<Prisma.TransactionClient>

  beforeEach(() => {
    jest.useFakeTimers({ now: NOW, doNotFake: ['nextTick', 'queueMicrotask', 'setImmediate'] })
    resetPrismaMock()
    prisma = prismaMock
    tx = mockDeep<Prisma.TransactionClient>()
    prisma.$transaction.mockImplementation(async (callback: unknown) =>
      (callback as (client: Prisma.TransactionClient) => unknown)(tx),
    )
  })

  afterEach(() => {
    jest.useRealTimers()
  })

  const run = (direction: TakeDownDirection, existing: { deletedAt: Date | null } | null) =>
    runTakeDownTransition<Row>({
      prisma,
      direction,
      current: async () => existing,
      mark: async () => ({ count: 1 }),
      load: async () => ({
        id: 't1',
        deletedAt: direction === 'take-down' ? NOW : null,
      }),
      notFound: () => new NotFoundException('Track t1 not found'),
      conflict: () => new ConflictException('Track t1 is already in that state'),
      audit: { entityType: 'track', entityId: 't1', staffId: 'staff-1' },
    })

  const expectAuditMetadata = (metadata: Prisma.InputJsonObject) =>
    expect(tx.auditLog.create).toHaveBeenCalledWith({
      data: expect.objectContaining({ metadata }),
    })

  it('audits a take-down as moving deletedAt from null to the write time', async () => {
    await run('take-down', null)

    expectAuditMetadata({
      reason: null,
      before: { deletedAt: null },
      after: { deletedAt: NOW.toISOString() },
    })
  })

  it('audits a restore with the deletedAt it cleared as the before state', async () => {
    await run('restore', { deletedAt: DELETED_AT })

    expectAuditMetadata({
      reason: null,
      before: { deletedAt: DELETED_AT.toISOString() },
      after: { deletedAt: null },
    })
  })
})
