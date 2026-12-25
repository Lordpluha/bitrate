import { beforeEach, describe, expect, it } from '@jest/globals'
import { ConflictException, NotFoundException } from '@nestjs/common'
import { type PrismaMock, prismaMock, resetPrismaMock } from '@test/mocks'
import { PromotionEventsService } from '../events'
import { PROMOTION_ERRORS } from '../promotion.errors'
import { PostsViewService } from './posts-view.service'
import { UpdateTranslationService } from './update-translation.service'

const ARTIST = 'a0000000-0000-7000-8000-000000000001'
const RELEASE = 'b0000000-0000-7000-8000-000000000001'
const PLAN = 'c0000000-0000-7000-8000-000000000001'
const STEP = 'd0000000-0000-7000-8000-000000000001'
const TRANSLATION = 'f0000000-0000-7000-8000-000000000001'

describe('UpdateTranslationService', () => {
  let prisma: PrismaMock
  let service: UpdateTranslationService

  beforeEach(() => {
    resetPrismaMock()
    prisma = prismaMock
    prisma.release.findFirst.mockResolvedValue({ scheduledAt: new Date() } as never)
    prisma.promotionPlan.findFirst.mockResolvedValue({
      id: PLAN,
      version: 1,
      status: 'READY',
    } as never)
    prisma.promotionPlanStep.findFirst.mockResolvedValue({ id: STEP, planId: PLAN } as never)
    prisma.promotionPlanStep.findUniqueOrThrow.mockResolvedValue({
      postsStatus: 'READY',
      postsFailure: null,
      posts: [],
    } as never)
    prisma.promotionPostTranslation.findFirst.mockResolvedValue({
      state: 'MACHINE',
      post: { revision: 3 },
    } as never)
    prisma.promotionPostTranslation.updateMany.mockResolvedValue({ count: 1 })
    service = new UpdateTranslationService(
      prisma,
      new PostsViewService(prisma),
      new PromotionEventsService(prisma),
    )
  })

  const sentData = () => {
    const call = prisma.promotionPostTranslation.updateMany.mock.calls[0]
    if (!call) throw new Error('updateMany was not called')
    return call[0].data
  }
  const eventNames = () =>
    prisma.promotionEvent.create.mock.calls.map(([args]) => (args.data as { name: string }).name)

  it('looks up the translation within the step with its state and master revision', async () => {
    await service.update(ARTIST, RELEASE, STEP, TRANSLATION, { rating: 1 })
    expect(prisma.promotionPostTranslation.findFirst).toHaveBeenCalledWith({
      where: { id: TRANSLATION, post: { stepId: STEP } },
      select: { state: true, post: { select: { revision: true } } },
    })
  })

  it('hides a translation of another step', async () => {
    prisma.promotionPostTranslation.findFirst.mockResolvedValue(null)
    await expect(service.update(ARTIST, RELEASE, STEP, TRANSLATION, { rating: 1 })).rejects.toThrow(
      new NotFoundException(PROMOTION_ERRORS.TRANSLATION_NOT_FOUND),
    )
  })

  it('refuses when the translation started translating after the read', async () => {
    prisma.promotionPostTranslation.updateMany.mockResolvedValue({ count: 0 })
    await expect(
      service.update(ARTIST, RELEASE, STEP, TRANSLATION, { text: 'Tekst' }),
    ).rejects.toThrow(new ConflictException(PROMOTION_ERRORS.TRANSLATION_BUSY))
    expect(prisma.promotionEvent.create).not.toHaveBeenCalled()
  })

  it('stores only a rating and records only the rating event', async () => {
    await service.update(ARTIST, RELEASE, STEP, TRANSLATION, { rating: -1 })
    expect(sentData()).toStrictEqual({ rating: -1 })
    expect(eventNames()).toEqual(['promotion.translation.rated'])
  })

  it('stores only an edit and records only the edit event', async () => {
    await service.update(ARTIST, RELEASE, STEP, TRANSLATION, { text: 'Tekst' })
    expect(sentData()).toStrictEqual({
      text: 'Tekst',
      state: 'EDITED',
      aiGenerated: false,
      sourceRevision: 3,
    })
    expect(eventNames()).toEqual(['promotion.translation.edited'])
  })
})
