import { beforeEach, describe, expect, it, jest } from '@jest/globals'
import { type PrismaMock, prismaMock, resetPrismaMock } from '@test/mocks'
import type { PromotionGenerator } from '../ai/generator'
import { PromotionEventsService } from '../events'
import type { InputModerationService } from '../moderation'
import { PROMOTION_ERRORS } from '../promotion.errors'
import { GeneratePlanService } from './generate-plan.service'

const ARTIST = 'a0000000-0000-7000-8000-000000000001'
const PLAN = 'c0000000-0000-7000-8000-000000000001'
const DATE = new Date('2026-09-26T18:00:00Z')
const PROFILE = {
  goal: 'BUZZ',
  channels: ['INSTAGRAM'],
  weeklyHours: 3,
  countries: ['UA'],
  audience: null,
  voiceWords: [],
  voiceExamples: [],
}

interface ReleaseState {
  deletedAt?: Date | null
  scheduledAt?: Date | null
  profile?: typeof PROFILE | null
}

describe('GeneratePlanService guards', () => {
  let prisma: PrismaMock
  let generator: { generate: jest.Mock }
  let moderation: { isAllowed: jest.Mock }
  let service: GeneratePlanService

  beforeEach(() => {
    resetPrismaMock()
    prisma = prismaMock
    generator = { generate: jest.fn() }
    moderation = { isAllowed: jest.fn(() => Promise.resolve(true)) }
    service = new GeneratePlanService(
      prisma,
      generator as unknown as PromotionGenerator,
      moderation as unknown as InputModerationService,
      new PromotionEventsService(prisma),
    )
  })

  const storedPlan = ({ deletedAt = null, scheduledAt = DATE, profile = PROFILE }: ReleaseState) =>
    prisma.promotionPlan.findUnique.mockResolvedValue({
      status: 'GENERATING',
      steps: [],
      release: {
        title: 'Afterglow',
        type: 'SINGLE',
        scheduledAt,
        publishedAt: null,
        deletedAt,
        territories: [],
        trackDrafts: [],
        owner: { id: ARTIST, username: 'demo', bio: null, promotionProfile: profile },
      },
    } as never)

  const expectFailed = (failure: string) =>
    expect(prisma.promotionPlan.updateMany).toHaveBeenCalledWith({
      where: { id: PLAN, status: 'GENERATING' },
      data: { status: 'FAILED', failure },
    })

  it('reads the plan it was given', async () => {
    prisma.promotionPlan.findUnique.mockResolvedValue(null)
    await service.generate(PLAN)
    expect(prisma.promotionPlan.findUnique).toHaveBeenCalledWith(
      expect.objectContaining({ where: { id: PLAN } }),
    )
  })

  it('does nothing for a plan that was deleted', async () => {
    prisma.promotionPlan.findUnique.mockResolvedValue(null)
    await expect(service.generate(PLAN)).resolves.toBeUndefined()
    expect(prisma.promotionPlan.updateMany).not.toHaveBeenCalled()
    expect(generator.generate).not.toHaveBeenCalled()
  })

  it.each<[string, ReleaseState]>([
    ['the release was deleted', { deletedAt: new Date('2026-09-01T00:00:00Z') }],
    ['the release has no date', { scheduledAt: null }],
    ['the artist has no promotion profile', { profile: null }],
  ])('fails the plan as unavailable when %s', async (_case, state) => {
    storedPlan(state)
    await service.generate(PLAN)
    expectFailed(PROMOTION_ERRORS.GENERATION_UNAVAILABLE)
    expect(moderation.isAllowed).not.toHaveBeenCalled()
    expect(generator.generate).not.toHaveBeenCalled()
  })

  it('rethrows an unexpected generation error so the job retries', async () => {
    storedPlan({})
    const boom = new Error('connection reset')
    generator.generate.mockImplementation(() => Promise.reject(boom))
    await expect(service.generate(PLAN)).rejects.toBe(boom)
    expect(prisma.promotionPlan.updateMany).not.toHaveBeenCalled()
  })

  it('only fails a plan that is still generating', async () => {
    await service.fail(PLAN, PROMOTION_ERRORS.GENERATION_REJECTED)
    expectFailed(PROMOTION_ERRORS.GENERATION_REJECTED)
  })
})
