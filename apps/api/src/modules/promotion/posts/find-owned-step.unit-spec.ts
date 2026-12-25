import { beforeEach, describe, expect, it } from '@jest/globals'
import { ConflictException, NotFoundException } from '@nestjs/common'
import { prismaMock, resetPrismaMock } from '@test/mocks'
import { PROMOTION_ERRORS } from '../promotion.errors'
import { findOwnedStep } from './find-owned-step'

const ARTIST = 'a0000000-0000-7000-8000-000000000001'
const RELEASE = 'b0000000-0000-7000-8000-000000000001'
const PLAN = 'c0000000-0000-7000-8000-000000000001'
const STEP = 'd0000000-0000-7000-8000-000000000001'

const step = { id: STEP, planId: PLAN, kind: 'POST', state: 'APPROVED', postsStatus: 'NONE' }

describe('findOwnedStep', () => {
  beforeEach(() => {
    resetPrismaMock()
    prismaMock.release.findFirst.mockResolvedValue({ scheduledAt: null } as never)
    prismaMock.promotionPlanStep.findFirst.mockResolvedValue(step as never)
  })

  const latest = (plan: { id: string } | null) =>
    prismaMock.promotionPlan.findFirst.mockResolvedValue(plan as never)

  it('returns a step of the latest plan of the caller’s release', async () => {
    latest({ id: PLAN })
    await expect(findOwnedStep(prismaMock, ARTIST, RELEASE, STEP)).resolves.toBe(step)
    expect(prismaMock.promotionPlanStep.findFirst).toHaveBeenCalledWith({
      where: { id: STEP, plan: { releaseId: RELEASE } },
      select: { id: true, planId: true, kind: true, state: true, postsStatus: true },
    })
  })

  it('reports a step of another release as not found', async () => {
    prismaMock.promotionPlanStep.findFirst.mockResolvedValue(null)
    await expect(findOwnedStep(prismaMock, ARTIST, RELEASE, STEP)).rejects.toThrow(
      new NotFoundException(PROMOTION_ERRORS.STEP_NOT_FOUND),
    )
  })

  it.each([
    ['a replaced plan version', { id: 'c0000000-0000-7000-8000-000000000009' }],
    ['a release without a plan', null],
  ])('keeps a step of %s read-only', async (_name, plan) => {
    latest(plan)
    await expect(findOwnedStep(prismaMock, ARTIST, RELEASE, STEP)).rejects.toThrow(
      new ConflictException(PROMOTION_ERRORS.PLAN_NOT_LATEST),
    )
  })
})
