import { beforeEach, describe, expect, it } from '@jest/globals'
import type { Prisma } from '@prisma/client'
import { type PrismaMock, prismaMock, resetPrismaMock } from '@test/mocks'
import { type DeepMockProxy, mockDeep } from 'jest-mock-extended'
import { AdminModerationService } from './admin-moderation.service'

const REPORT = {
  id: 'report-1',
  reporterId: 'user-1',
  entityType: 'track',
  entityId: 'track-1',
  reason: 'spam',
  details: null,
  status: 'OPEN',
  resolvedAt: null,
  createdAt: new Date('2026-09-01T00:00:00.000Z'),
  updatedAt: new Date('2026-09-01T00:00:00.000Z'),
}

describe('AdminModerationService queries', () => {
  let service: AdminModerationService
  let prisma: PrismaMock
  let transaction: DeepMockProxy<Prisma.TransactionClient>

  beforeEach(() => {
    resetPrismaMock()
    prisma = prismaMock
    transaction = mockDeep<Prisma.TransactionClient>()
    prisma.$transaction.mockImplementation(async (callback: unknown) =>
      (callback as (client: Prisma.TransactionClient) => unknown)(transaction),
    )
    service = new AdminModerationService(prisma)
  })

  it('counts the total with the same filter as the listed page', async () => {
    prisma.moderationReport.findMany.mockResolvedValue([] as never)
    prisma.moderationReport.count.mockResolvedValue(0)

    await service.findAll({ status: 'REVIEWING', entityType: 'album' })

    expect(prisma.moderationReport.count).toHaveBeenCalledWith({
      where: { status: 'REVIEWING', entityType: 'album' },
    })
  })

  it('looks the report up by the requested id', async () => {
    prisma.moderationReport.findFirst.mockResolvedValue(null)

    await expect(service.findById('report-9')).rejects.toThrow()

    expect(prisma.moderationReport.findFirst).toHaveBeenCalledWith({ where: { id: 'report-9' } })
  })

  it('returns sibling reports newest first with an id tie-break', async () => {
    prisma.moderationReport.findFirst.mockResolvedValue(REPORT as never)
    prisma.moderationReport.findMany.mockResolvedValue([] as never)
    prisma.track.findUnique.mockResolvedValue(null)

    await service.findById('report-1')

    expect(prisma.moderationReport.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ orderBy: [{ createdAt: 'desc' }, { id: 'desc' }] }),
    )
  })

  it('reads only the current status of the report it is about to move', async () => {
    prisma.moderationReport.findFirst.mockResolvedValue({ status: 'OPEN' } as never)
    prisma.moderationReport.update.mockResolvedValue(REPORT as never)

    await service.updateStatus('report-1', { status: 'REVIEWING' })

    expect(prisma.moderationReport.findFirst).toHaveBeenCalledWith({
      where: { id: 'report-1' },
      select: { status: true },
    })
  })

  it('writes the requested status, with resolvedAt, for every report in a batch', async () => {
    prisma.moderationReport.findFirst.mockResolvedValue({ status: 'OPEN' } as never)
    transaction.moderationReport.updateManyAndReturn.mockResolvedValue([
      { ...REPORT, status: 'RESOLVED' },
    ] as never)

    await service.advanceMany(['report-1'], 'RESOLVED', 'staff-1')

    expect(transaction.moderationReport.updateManyAndReturn).toHaveBeenCalledWith({
      where: { id: 'report-1', status: 'OPEN' },
      data: { status: 'RESOLVED', resolvedAt: expect.any(Date) },
    })
  })
})
