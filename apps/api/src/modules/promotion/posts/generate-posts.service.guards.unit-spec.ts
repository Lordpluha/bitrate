import { beforeEach, describe, expect, it } from '@jest/globals'
import { mockTransaction, type PrismaMock, prismaMock, resetPrismaMock } from '@test/mocks'
import {
  type PromotionGenerator,
  PromotionModelUnavailableError,
  PromotionOutputRejectedError,
} from '../ai/generator'
import { PROMOTION_ERRORS } from '../promotion.errors'
import { GeneratePostsService } from './generate-posts.service'
import { GEN_STEP, generatorMock, stepRow } from './generate-posts.service.fixtures'

describe('GeneratePostsService guards and failures', () => {
  let prisma: PrismaMock
  let generator: ReturnType<typeof generatorMock>
  let service: GeneratePostsService

  const failedWith = (failure: string) => ({
    where: { id: GEN_STEP, postsStatus: 'GENERATING' as const },
    data: { postsStatus: 'FAILED' as const, postsFailure: failure },
  })

  beforeEach(() => {
    resetPrismaMock()
    prisma = prismaMock
    mockTransaction(prisma)
    generator = generatorMock()
    service = new GeneratePostsService(prisma, generator as unknown as PromotionGenerator)
    prisma.promotionPlanStep.findUnique.mockResolvedValue(stepRow() as never)
  })

  it('reads the step it was asked for', async () => {
    prisma.promotionPlanStep.findUnique.mockResolvedValue(null)
    await service.generate(GEN_STEP)
    expect(prisma.promotionPlanStep.findUnique).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: GEN_STEP },
        select: expect.objectContaining({ postsStatus: true, channels: true }),
      }),
    )
  })

  it('does nothing for a step that no longer exists', async () => {
    prisma.promotionPlanStep.findUnique.mockResolvedValue(null)
    await expect(service.generate(GEN_STEP)).resolves.toBeUndefined()
    expect(generator.generate).not.toHaveBeenCalled()
    expect(prisma.promotionPlanStep.updateMany).not.toHaveBeenCalled()
  })

  it('does nothing for a step whose drafts are no longer generating', async () => {
    prisma.promotionPlanStep.findUnique.mockResolvedValue(
      stepRow({ postsStatus: 'READY' }) as never,
    )
    await service.generate(GEN_STEP)
    expect(generator.generate).not.toHaveBeenCalled()
    expect(prisma.promotionPlanStep.updateMany).not.toHaveBeenCalled()
  })

  it('fails the drafts without asking a model when the release has no date', async () => {
    prisma.promotionPlanStep.findUnique.mockResolvedValue(stepRow({ scheduledAt: null }) as never)
    await service.generate(GEN_STEP)
    expect(generator.generate).not.toHaveBeenCalled()
    expect(prisma.promotionPlanStep.updateMany).toHaveBeenCalledWith(
      failedWith(PROMOTION_ERRORS.GENERATION_UNAVAILABLE),
    )
  })

  it('settles the drafts as rejected when the output failed its checks twice', async () => {
    generator.generate.mockRejectedValue(new PromotionOutputRejectedError('copy', []))
    await service.generate(GEN_STEP)
    expect(prisma.promotionPlanStep.updateMany).toHaveBeenCalledTimes(1)
    expect(prisma.promotionPlanStep.updateMany).toHaveBeenCalledWith(
      failedWith(PROMOTION_ERRORS.GENERATION_REJECTED),
    )
    expect(prisma.promotionPost.upsert).not.toHaveBeenCalled()
  })

  it('settles the drafts as unavailable when no model answered', async () => {
    generator.generate.mockRejectedValue(new PromotionModelUnavailableError('copy'))
    await service.generate(GEN_STEP)
    expect(prisma.promotionPlanStep.updateMany).toHaveBeenCalledWith(
      failedWith(PROMOTION_ERRORS.GENERATION_UNAVAILABLE),
    )
  })

  it('rethrows any other error so the job retries, leaving the drafts generating', async () => {
    const error = new Error('database gone')
    generator.generate.mockRejectedValue(error)
    await expect(service.generate(GEN_STEP)).rejects.toBe(error)
    expect(prisma.promotionPlanStep.updateMany).not.toHaveBeenCalled()
  })
})
