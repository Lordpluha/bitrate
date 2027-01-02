import { beforeEach, describe, expect, it } from '@jest/globals'
import { NotFoundException } from '@nestjs/common'
import { prismaMock, resetPrismaMock } from '@test/mocks'
import { PROMOTION_ERRORS } from '../promotion.errors'
import { PlanViewService } from './plan-view.service'

const ARTIST = 'a0000000-0000-7000-8000-000000000001'
const RELEASE = 'b0000000-0000-7000-8000-000000000001'
const DATE = new Date('2026-09-26T18:00:00Z')

const plan = {
  id: 'plan-2',
  version: 2,
  status: 'READY',
  failure: null,
  createdAt: new Date('2026-08-01T00:00:00Z'),
  steps: [
    { id: 'step-1', position: 0, offsetDays: -7, title: 'Tease' },
    { id: 'step-2', position: 1, offsetDays: 2, title: 'Thank fans' },
  ],
}

describe('PlanViewService', () => {
  let service: PlanViewService

  beforeEach(() => {
    resetPrismaMock()
    service = new PlanViewService(prismaMock)
  })

  const ownedRelease = (scheduledAt: Date | null, publishedAt: Date | null = null) =>
    prismaMock.release.findFirst.mockResolvedValue({ scheduledAt, publishedAt } as never)

  it('reads the newest plan version of the release with its ordered steps', async () => {
    ownedRelease(DATE)
    prismaMock.promotionPlan.findFirst.mockResolvedValue(plan as never)
    await service.view(ARTIST, RELEASE)
    expect(prismaMock.promotionPlan.findFirst).toHaveBeenCalledWith({
      where: { releaseId: RELEASE },
      orderBy: { version: 'desc' },
      select: {
        id: true,
        version: true,
        status: true,
        failure: true,
        createdAt: true,
        steps: {
          orderBy: { position: 'asc' },
          select: expect.objectContaining({ id: true, offsetDays: true, title: true }),
        },
      },
    })
  })

  it('dates every step from the current release date', async () => {
    ownedRelease(DATE)
    prismaMock.promotionPlan.findFirst.mockResolvedValue(plan as never)
    const view = await service.view(ARTIST, RELEASE)
    expect(view).toMatchObject({ id: 'plan-2', version: 2, releaseDate: DATE })
    expect(view.steps.map((s) => [s.id, s.dueAt])).toEqual([
      ['step-1', new Date('2026-09-19T18:00:00Z')],
      ['step-2', new Date('2026-09-28T18:00:00Z')],
    ])
  })

  it('dates steps from publication when the release never had a planned date', async () => {
    ownedRelease(null, DATE)
    prismaMock.promotionPlan.findFirst.mockResolvedValue(plan as never)
    const view = await service.view(ARTIST, RELEASE)
    expect(view.releaseDate).toEqual(DATE)
    expect(view.steps[1]?.dueAt).toEqual(new Date('2026-09-28T18:00:00Z'))
  })

  it('leaves steps undated while the release has no date', async () => {
    ownedRelease(null)
    prismaMock.promotionPlan.findFirst.mockResolvedValue(plan as never)
    const view = await service.view(ARTIST, RELEASE)
    expect(view.releaseDate).toBeNull()
    expect(view.steps.map((s) => s.dueAt)).toEqual([null, null])
  })

  it('reports a missing plan as not found', async () => {
    ownedRelease(DATE)
    prismaMock.promotionPlan.findFirst.mockResolvedValue(null)
    const view = service.view(ARTIST, RELEASE)
    await expect(view).rejects.toBeInstanceOf(NotFoundException)
    await expect(view).rejects.toThrow(PROMOTION_ERRORS.PLAN_NOT_FOUND)
  })
})
