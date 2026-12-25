import { beforeEach, describe, expect, it } from '@jest/globals'
import { ConflictException } from '@nestjs/common'
import type { Prisma } from '@prisma/client'
import { type PrismaMock, prismaMock, resetPrismaMock } from '@test/mocks'
import type { UpdatePromotionStepInput } from '../dtos'
import { PromotionEventsService } from '../events'
import { PROMOTION_ERRORS } from '../promotion.errors'
import { PlanViewService } from './plan-view.service'
import { UpdateStepService } from './update-step.service'

const ARTIST = 'a0000000-0000-7000-8000-000000000001'
const RELEASE = 'b0000000-0000-7000-8000-000000000001'
const PLAN = 'c0000000-0000-7000-8000-000000000001'
const STEP = 'd0000000-0000-7000-8000-000000000001'
const DATE = new Date('2026-09-26T18:00:00Z')

describe('UpdateStepService changes', () => {
  let prisma: PrismaMock
  let service: UpdateStepService

  beforeEach(() => {
    resetPrismaMock()
    prisma = prismaMock
    service = new UpdateStepService(
      prisma,
      new PlanViewService(prisma),
      new PromotionEventsService(prisma),
    )
    prisma.release.findFirst.mockResolvedValue({ scheduledAt: DATE } as never)
    prisma.promotionPlanStep.findFirst.mockResolvedValue({ planId: PLAN } as never)
    prisma.promotionPlanStep.updateMany.mockResolvedValue({ count: 1 })
    prisma.promotionPlan.findFirst
      .mockResolvedValueOnce({ id: PLAN, version: 2, status: 'READY' } as never)
      .mockResolvedValueOnce({ id: PLAN, steps: [] } as never)
  })

  const updateArgs = () =>
    prisma.promotionPlanStep.updateMany.mock.calls[0]?.[0] as
      | Prisma.PromotionPlanStepUpdateManyArgs
      | undefined
  const appliedData = () => updateArgs()?.data
  const allowedStates = () => updateArgs()?.where?.state

  it('looks the step up on a plan of this release only', async () => {
    await service.update(ARTIST, RELEASE, STEP, { action: 'approve' })
    expect(prisma.promotionPlanStep.findFirst).toHaveBeenCalledWith({
      where: { id: STEP, plan: { releaseId: RELEASE } },
      select: { planId: true },
    })
  })

  it('treats a release without any plan as not the latest version', async () => {
    prisma.promotionPlan.findFirst.mockReset()
    prisma.promotionPlan.findFirst.mockResolvedValue(null)
    await expect(service.update(ARTIST, RELEASE, STEP, { action: 'approve' })).rejects.toThrow(
      new ConflictException(PROMOTION_ERRORS.PLAN_NOT_LATEST),
    )
    expect(prisma.promotionPlanStep.updateMany).not.toHaveBeenCalled()
  })

  it.each([
    ['reject', ['SUGGESTED', 'APPROVED', 'EDITED'], 'REJECTED'],
    ['done', ['APPROVED', 'EDITED'], 'DONE'],
  ] as const)('lets %s start only from %j', async (action, states, target) => {
    await service.update(ARTIST, RELEASE, STEP, { action })
    expect(allowedStates()).toEqual({ in: states })
    expect(appliedData()).toStrictEqual({ state: target })
  })

  it.each<[string, UpdatePromotionStepInput, Record<string, unknown>]>([
    [
      'only the title',
      { action: 'edit', title: 'Teaser' },
      { state: 'EDITED', aiGenerated: false, title: 'Teaser' },
    ],
    [
      'only the body',
      { action: 'edit', body: 'Out Sep 26' },
      { state: 'EDITED', aiGenerated: false, body: 'Out Sep 26' },
    ],
    [
      'both texts',
      { action: 'edit', title: 'Teaser', body: 'Out Sep 26' },
      { state: 'EDITED', aiGenerated: false, title: 'Teaser', body: 'Out Sep 26' },
    ],
  ])('an edit of %s writes only the given fields', async (_name, input, data) => {
    await service.update(ARTIST, RELEASE, STEP, input)
    expect(appliedData()).toStrictEqual(data)
  })
})
