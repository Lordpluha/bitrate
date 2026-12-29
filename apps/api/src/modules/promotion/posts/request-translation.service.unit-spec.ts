import { beforeEach, describe, expect, it, jest } from '@jest/globals'
import { ConflictException, NotFoundException } from '@nestjs/common'
import { makeQueueMock, type PrismaMock, prismaMock, resetPrismaMock } from '@test/mocks'
import type { Queue } from 'bullmq'
import { PROMOTION_ERRORS } from '../promotion.errors'
import { PROMOTION_JOB_OPTIONS, PROMOTION_JOBS } from '../promotion.queue'
import type { AiQuotaService } from '../usage'
import type { PostsViewService } from './posts-view.service'
import { RequestTranslationService } from './request-translation.service'

const ARTIST = 'a0000000-0000-7000-8000-000000000001'
const RELEASE = 'b0000000-0000-7000-8000-000000000001'
const PLAN = 'c0000000-0000-7000-8000-000000000001'
const STEP = 'd0000000-0000-7000-8000-000000000001'
const POST = 'e0000000-0000-7000-8000-000000000001'
const TRANSLATION = 'f0000000-0000-7000-8000-000000000001'
const VIEW = { stepId: STEP, status: 'READY', failure: null, posts: [] }

describe('RequestTranslationService', () => {
  let prisma: PrismaMock
  let queue: ReturnType<typeof makeQueueMock>
  let quota: { assertAvailable: jest.Mock }
  let views: { view: jest.Mock }
  let service: RequestTranslationService

  beforeEach(() => {
    resetPrismaMock()
    prisma = prismaMock
    queue = makeQueueMock()
    quota = { assertAvailable: jest.fn(() => Promise.resolve()) }
    views = { view: jest.fn(() => Promise.resolve(VIEW)) }
    service = new RequestTranslationService(
      prisma,
      quota as unknown as AiQuotaService,
      views as unknown as PostsViewService,
      queue as unknown as Queue,
    )
    prisma.release.findFirst.mockResolvedValue({ scheduledAt: new Date() } as never)
    prisma.promotionPlan.findFirst.mockResolvedValue({ id: PLAN, version: 1 } as never)
    prisma.promotionPlanStep.findFirst.mockResolvedValue({
      id: STEP,
      planId: PLAN,
      kind: 'POST',
      state: 'APPROVED',
      postsStatus: 'READY',
    } as never)
    prisma.promotionPostTranslation.upsert.mockResolvedValue({ id: TRANSLATION } as never)
  })

  const post = (translations: { state: string }[]) =>
    prisma.promotionPost.findFirst.mockResolvedValue({ revision: 4, translations } as never)

  const request = () => service.request(ARTIST, RELEASE, STEP, POST, 'uk')

  it('hides a step of another release before reading the post', async () => {
    prisma.promotionPlanStep.findFirst.mockResolvedValue(null)
    await expect(request()).rejects.toBeInstanceOf(NotFoundException)
    expect(prisma.promotionPost.findFirst).not.toHaveBeenCalled()
  })

  it('looks the post up within the step, with only the requested language', async () => {
    post([])
    await request()
    expect(prisma.promotionPost.findFirst).toHaveBeenCalledWith({
      where: { id: POST, stepId: STEP },
      select: {
        revision: true,
        translations: { where: { language: 'uk' }, select: { state: true } },
      },
    })
  })

  it('reports a post missing from the step', async () => {
    prisma.promotionPost.findFirst.mockResolvedValue(null)
    await expect(request()).rejects.toThrow(new NotFoundException(PROMOTION_ERRORS.POST_NOT_FOUND))
    expect(quota.assertAvailable).not.toHaveBeenCalled()
    expect(queue.add).not.toHaveBeenCalled()
  })

  it('refuses while the language is already translating', async () => {
    post([{ state: 'TRANSLATING' }])
    await expect(request()).rejects.toThrow(
      new ConflictException(PROMOTION_ERRORS.TRANSLATION_BUSY),
    )
    expect(prisma.promotionPostTranslation.upsert).not.toHaveBeenCalled()
    expect(queue.add).not.toHaveBeenCalled()
  })

  it('does not start a translation when the AI quota is spent', async () => {
    post([])
    quota.assertAvailable.mockImplementation(() => Promise.reject(new Error('quota')))
    await expect(request()).rejects.toThrow('quota')
    expect(quota.assertAvailable).toHaveBeenCalledWith(ARTIST)
    expect(prisma.promotionPostTranslation.upsert).not.toHaveBeenCalled()
  })

  it.each([
    ['a first translation', []],
    ['an edited translation', [{ state: 'EDITED' }]],
    ['a failed translation', [{ state: 'FAILED' }]],
  ])('starts %s from the current master revision', async (_label, translations) => {
    post(translations)
    await request()
    expect(prisma.promotionPostTranslation.upsert).toHaveBeenCalledWith({
      where: { postId_language: { postId: POST, language: 'uk' } },
      create: { postId: POST, language: 'uk', state: 'TRANSLATING', sourceRevision: 4 },
      update: { state: 'TRANSLATING', sourceRevision: 4 },
      select: { id: true },
    })
  })

  it('queues one job for the translation and returns the refreshed view', async () => {
    post([])
    const view = await request()
    expect(queue.add).toHaveBeenCalledTimes(1)
    expect(queue.add).toHaveBeenCalledWith(
      PROMOTION_JOBS.TRANSLATE_POST,
      { translationId: TRANSLATION },
      PROMOTION_JOB_OPTIONS,
    )
    expect(views.view).toHaveBeenCalledWith(ARTIST, RELEASE, STEP)
    expect(view).toBe(VIEW)
  })
})
