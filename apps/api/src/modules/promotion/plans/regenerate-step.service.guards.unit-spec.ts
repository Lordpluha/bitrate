import { beforeEach, describe, expect, it, jest } from '@jest/globals'
import { prismaMock, resetPrismaMock } from '@test/mocks'
import type { PromotionGenerator } from '../ai/generator'
import type { InputModerationService } from '../moderation'
import { PROMOTION_ERRORS } from '../promotion.errors'
import { RegenerateStepService } from './regenerate-step.service'

const ARTIST = 'a0000000-0000-7000-8000-000000000001'
const STEP = 'd0000000-0000-7000-8000-000000000001'
const DATE = new Date('2026-09-26T18:00:00Z')
const PROFILE = {
  goal: 'BUZZ',
  channels: ['INSTAGRAM'],
  weeklyHours: 3,
  countries: [],
  audience: null,
  voiceWords: [],
  voiceExamples: [],
}

interface ReleaseState {
  scheduledAt?: Date | null
  deletedAt?: Date | null
  promotionProfile?: typeof PROFILE | null
}

describe('RegenerateStepService guards', () => {
  let generator: { generate: jest.Mock }
  let moderation: { isAllowed: jest.Mock }
  let service: RegenerateStepService

  beforeEach(() => {
    resetPrismaMock()
    generator = { generate: jest.fn() }
    moderation = { isAllowed: jest.fn(() => Promise.resolve(true)) }
    service = new RegenerateStepService(
      prismaMock,
      generator as unknown as PromotionGenerator,
      moderation as unknown as InputModerationService,
    )
  })

  const storedStep = (state: ReleaseState = {}) =>
    prismaMock.promotionPlanStep.findUnique.mockResolvedValue({
      regenerating: true,
      offsetDays: -7,
      kind: 'POST',
      channels: ['INSTAGRAM'],
      title: 'Share a hook',
      body: 'Post the first 15 seconds.',
      plan: {
        release: {
          title: 'Afterglow',
          type: 'SINGLE',
          publishedAt: null,
          scheduledAt: state.scheduledAt === undefined ? DATE : state.scheduledAt,
          deletedAt: state.deletedAt ?? null,
          territories: [],
          trackDrafts: [],
          owner: {
            id: ARTIST,
            username: 'demo',
            bio: null,
            promotionProfile:
              state.promotionProfile === undefined ? PROFILE : state.promotionProfile,
          },
        },
      },
    } as never)

  const expectFailure = (failure: string) =>
    expect(prismaMock.promotionPlanStep.updateMany).toHaveBeenCalledWith({
      where: { id: STEP, regenerating: true },
      data: { regenerating: false, regenerationFailure: failure },
    })

  it('reads the step by its id', async () => {
    storedStep()
    generator.generate.mockImplementation(() =>
      Promise.resolve({ model: 'm', output: { title: 'Hook', body: 'Short.' } }),
    )
    await service.regenerate(STEP)
    expect(prismaMock.promotionPlanStep.findUnique).toHaveBeenCalledWith({
      where: { id: STEP },
      select: expect.objectContaining({ regenerating: true, title: true, body: true }),
    })
  })

  it('does nothing for a deleted step', async () => {
    prismaMock.promotionPlanStep.findUnique.mockResolvedValue(null)
    await expect(service.regenerate(STEP)).resolves.toBeUndefined()
    expect(prismaMock.promotionPlanStep.updateMany).not.toHaveBeenCalled()
  })

  it.each<[string, ReleaseState]>([
    ['the release was deleted', { deletedAt: new Date('2026-09-01T00:00:00Z') }],
    ['the release lost its date', { scheduledAt: null }],
    ['the artist has no promotion profile', { promotionProfile: null }],
  ])('fails as unavailable without asking the model when %s', async (_why, state) => {
    storedStep(state)
    await service.regenerate(STEP)
    expect(moderation.isAllowed).not.toHaveBeenCalled()
    expect(generator.generate).not.toHaveBeenCalled()
    expectFailure(PROMOTION_ERRORS.GENERATION_UNAVAILABLE)
  })

  it('rethrows an unexpected error so the job retries, keeping the running flag', async () => {
    storedStep()
    const boom = new Error('database down')
    generator.generate.mockImplementation(() => Promise.reject(boom))
    await expect(service.regenerate(STEP)).rejects.toBe(boom)
    expect(prismaMock.promotionPlanStep.updateMany).not.toHaveBeenCalled()
  })
})
