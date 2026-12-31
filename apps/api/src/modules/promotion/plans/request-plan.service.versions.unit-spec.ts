import { beforeEach, describe, expect, it, jest } from '@jest/globals'
import { ConflictException } from '@nestjs/common'
import { Prisma } from '@prisma/client'
import {
  makeQueueMock,
  mockTransaction,
  type PrismaMock,
  prismaMock,
  resetPrismaMock,
} from '@test/mocks'
import type { Queue } from 'bullmq'
import { PROMOTION_ERRORS } from '../promotion.errors'
import type { AiQuotaService } from '../usage'
import { PlanViewService } from './plan-view.service'
import { RequestPlanService } from './request-plan.service'

const ARTIST = 'a0000000-0000-7000-8000-000000000001'
const RELEASE = 'b0000000-0000-7000-8000-000000000001'
const PLAN = 'c0000000-0000-7000-8000-000000000001'
const NEXT = 'c0000000-0000-7000-8000-000000000002'
const DATE = new Date('2026-09-26T18:00:00Z')

const prismaError = (code: string) =>
  new Prisma.PrismaClientKnownRequestError('Prisma failed', { code, clientVersion: 'test' })

describe('RequestPlanService versions', () => {
  let prisma: PrismaMock
  let queue: ReturnType<typeof makeQueueMock>
  let service: RequestPlanService

  beforeEach(() => {
    resetPrismaMock()
    prisma = prismaMock
    mockTransaction(prisma)
    queue = makeQueueMock()
    const quota = { assertAvailable: jest.fn(() => Promise.resolve()) }
    service = new RequestPlanService(
      prisma,
      quota as unknown as AiQuotaService,
      new PlanViewService(prisma),
      queue as unknown as Queue,
    )
    prisma.release.findFirst.mockResolvedValue({ scheduledAt: null, publishedAt: DATE } as never)
    prisma.artistPromotionProfile.findUnique.mockResolvedValue({ artistId: ARTIST } as never)
  })

  const firstVersion = () =>
    prisma.promotionPlan.findFirst.mockResolvedValueOnce(null).mockResolvedValueOnce({
      id: NEXT,
      version: 1,
      status: 'GENERATING',
      failure: null,
      createdAt: DATE,
      steps: [],
    } as never)

  it("checks the caller's own promotion profile", async () => {
    firstVersion()
    prisma.promotionPlan.create.mockResolvedValue({ id: NEXT } as never)
    await service.request(ARTIST, RELEASE)
    expect(prisma.artistPromotionProfile.findUnique).toHaveBeenCalledWith({
      where: { artistId: ARTIST },
      select: { artistId: true },
    })
  })

  it('creates version 1 without copying steps when the release has no plan yet', async () => {
    firstVersion()
    prisma.promotionPlan.create.mockResolvedValue({ id: NEXT } as never)
    const view = await service.request(ARTIST, RELEASE)
    expect(prisma.promotionPlan.create).toHaveBeenCalledWith({
      data: { releaseId: RELEASE, version: 1 },
      select: { id: true },
    })
    expect(prisma.promotionPlanStep.findMany).not.toHaveBeenCalled()
    expect(prisma.promotionPlanStep.createMany).not.toHaveBeenCalled()
    expect(queue.add).toHaveBeenCalledWith(
      'generate-plan',
      { planId: NEXT },
      expect.objectContaining({ jobId: `plan-${NEXT}` }),
    )
    expect(view.status).toBe('GENERATING')
  })

  it('copies kept steps in their original order', async () => {
    prisma.promotionPlan.findFirst
      .mockResolvedValueOnce({ id: PLAN, version: 1, status: 'READY' } as never)
      .mockResolvedValueOnce({ id: NEXT, version: 2, status: 'GENERATING', steps: [] } as never)
    prisma.promotionPlan.create.mockResolvedValue({ id: NEXT } as never)
    prisma.promotionPlanStep.findMany.mockResolvedValue([])
    await service.request(ARTIST, RELEASE)
    expect(prisma.promotionPlanStep.findMany).toHaveBeenCalledWith({
      where: { planId: PLAN, state: { in: ['APPROVED', 'EDITED', 'DONE'] } },
      orderBy: { position: 'asc' },
    })
  })

  it('reports a concurrent request that lost the unique version race as generating', async () => {
    prisma.promotionPlan.findFirst.mockResolvedValueOnce(null)
    prisma.promotionPlan.create.mockRejectedValue(prismaError('P2002'))
    await expect(service.request(ARTIST, RELEASE)).rejects.toThrow(
      new ConflictException(PROMOTION_ERRORS.PLAN_GENERATING),
    )
    expect(queue.add).not.toHaveBeenCalled()
  })

  it('passes on other database errors unchanged', async () => {
    const error = prismaError('P2003')
    prisma.promotionPlan.findFirst.mockResolvedValueOnce(null)
    prisma.promotionPlan.create.mockRejectedValue(error)
    await expect(service.request(ARTIST, RELEASE)).rejects.toBe(error)
    expect(queue.add).not.toHaveBeenCalled()
  })

  it('passes on a non-Prisma error that merely carries a unique-violation code', async () => {
    const error = Object.assign(new Error('driver failed'), { code: 'P2002' })
    prisma.promotionPlan.findFirst.mockResolvedValueOnce(null)
    prisma.promotionPlan.create.mockRejectedValue(error)
    await expect(service.request(ARTIST, RELEASE)).rejects.toBe(error)
  })
})
