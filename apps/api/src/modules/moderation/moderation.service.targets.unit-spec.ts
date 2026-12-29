import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals'
import { NotFoundException } from '@nestjs/common'
import type { Prisma } from '@prisma/client'
import { type PrismaMock, prismaMock, resetPrismaMock } from '@test/mocks'
import { type DeepMockProxy, mockDeep } from 'jest-mock-extended'
import type { CreateReportDto } from './moderation.dto'
import { ModerationService } from './moderation.service'

const REPORTER_ID = '018f47a2-7b5d-7cc3-8d25-8aa38e5f4eb1'
const TARGET_ID = '018f47a2-7b5d-7cc3-8d25-8aa38e5f4eb2'

const reportDto = (
  entityType: CreateReportDto['entityType'],
  entityId: string = TARGET_ID,
): CreateReportDto => ({ entityType, entityId, reason: 'Spam' })

describe('ModerationService target lookup and duplicates', () => {
  let prisma: PrismaMock
  let transaction: DeepMockProxy<Prisma.TransactionClient>
  let service: ModerationService

  beforeEach(() => {
    resetPrismaMock()
    prisma = prismaMock
    transaction = mockDeep<Prisma.TransactionClient>()
    prisma.$transaction.mockImplementation(async (callback: unknown) =>
      (callback as (client: Prisma.TransactionClient) => unknown)(transaction),
    )
    transaction.$queryRaw.mockResolvedValue([] as never)
    transaction.moderationReport.findFirst.mockResolvedValue(null)
    transaction.moderationReport.count.mockResolvedValue(0)
    transaction.moderationReport.create.mockResolvedValue({ id: 'report-new' } as never)
    service = new ModerationService(prisma)
  })

  afterEach(() => {
    jest.restoreAllMocks()
  })

  it('looks up a live artist by id only', async () => {
    transaction.artist.findFirst.mockResolvedValue({ id: TARGET_ID } as never)

    await expect(service.createReport(REPORTER_ID, reportDto('artist'))).resolves.toEqual({
      id: 'report-new',
    })

    expect(transaction.artist.findFirst).toHaveBeenCalledWith({
      where: { id: TARGET_ID, deletedAt: null },
      select: { id: true },
    })
  })

  it('reports another live user after checking the account exists', async () => {
    transaction.user.findFirst.mockResolvedValue({ id: TARGET_ID } as never)

    await expect(service.createReport(REPORTER_ID, reportDto('user'))).resolves.toEqual({
      id: 'report-new',
    })

    expect(transaction.user.findFirst).toHaveBeenCalledWith({
      where: { id: TARGET_ID, deletedAt: null },
      select: { id: true },
    })
    expect(transaction.moderationReport.create).toHaveBeenCalledTimes(1)
  })

  it('rejects a report against a missing or deleted user', async () => {
    transaction.user.findFirst.mockResolvedValue(null)

    await expect(service.createReport(REPORTER_ID, reportDto('user'))).rejects.toThrow(
      NotFoundException,
    )
    expect(transaction.moderationReport.create).not.toHaveBeenCalled()
  })

  it('allows a non-user entity whose id equals the reporter id', async () => {
    transaction.artist.findFirst.mockResolvedValue({ id: REPORTER_ID } as never)

    await expect(
      service.createReport(REPORTER_ID, reportDto('artist', REPORTER_ID)),
    ).resolves.toEqual({ id: 'report-new' })

    expect(transaction.artist.findFirst).toHaveBeenCalledTimes(1)
  })

  it('checks duplicates only among the reporter active reports for the same target', async () => {
    transaction.track.findFirst.mockResolvedValue({ id: TARGET_ID } as never)

    await service.createReport(REPORTER_ID, reportDto('track'))

    expect(transaction.moderationReport.findFirst).toHaveBeenCalledWith({
      where: {
        reporterId: REPORTER_ID,
        entityType: 'track',
        entityId: TARGET_ID,
        status: { in: ['OPEN', 'REVIEWING'] },
      },
      orderBy: { createdAt: 'desc' },
      select: expect.objectContaining({ id: true, status: true }),
    })
  })
})
