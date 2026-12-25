import { beforeEach, describe, expect, it } from '@jest/globals'
import { type PrismaMock, prismaMock, resetPrismaMock } from '@test/mocks'
import { PostsViewService } from './posts-view.service'

const ARTIST = 'a0000000-0000-7000-8000-000000000001'
const RELEASE = 'b0000000-0000-7000-8000-000000000001'
const PLAN = 'c0000000-0000-7000-8000-000000000001'
const STEP = 'd0000000-0000-7000-8000-000000000001'
const POST = 'e0000000-0000-7000-8000-000000000001'

describe('PostsViewService', () => {
  let prisma: PrismaMock
  let service: PostsViewService

  beforeEach(() => {
    resetPrismaMock()
    prisma = prismaMock
    service = new PostsViewService(prisma)
    prisma.release.findFirst.mockResolvedValue({ scheduledAt: new Date() } as never)
    prisma.promotionPlanStep.findFirst.mockResolvedValue({ id: STEP, planId: PLAN } as never)
    prisma.promotionPlan.findFirst.mockResolvedValue({ id: PLAN, version: 1 } as never)
  })

  it('reads the step drafts and their translations in a stable order', async () => {
    prisma.promotionPlanStep.findUniqueOrThrow.mockResolvedValue({
      postsStatus: 'READY',
      postsFailure: null,
      posts: [],
    } as never)
    await service.view(ARTIST, RELEASE, STEP)
    expect(prisma.promotionPlanStep.findUniqueOrThrow).toHaveBeenCalledWith({
      where: { id: STEP },
      select: {
        postsStatus: true,
        postsFailure: true,
        posts: {
          orderBy: { channel: 'asc' },
          select: {
            id: true,
            channel: true,
            text: true,
            hashtags: true,
            aiGenerated: true,
            revision: true,
            translations: {
              orderBy: { language: 'asc' },
              select: {
                id: true,
                language: true,
                text: true,
                state: true,
                aiGenerated: true,
                rating: true,
              },
            },
          },
        },
      },
    })
  })

  it('returns the status, the failure and each draft with its channel limit', async () => {
    const translations = [{ id: 't1', language: 'de', text: 'Hallo', state: 'MACHINE' }]
    prisma.promotionPlanStep.findUniqueOrThrow.mockResolvedValue({
      postsStatus: 'FAILED',
      postsFailure: 'generation_rejected',
      posts: [
        { id: POST, channel: 'TELEGRAM', text: 'Out now.', hashtags: [], translations },
        { id: 'p2', channel: 'TIKTOK', text: 'Hook.', hashtags: ['#a'], translations: [] },
      ],
    } as never)
    await expect(service.view(ARTIST, RELEASE, STEP)).resolves.toEqual({
      stepId: STEP,
      status: 'FAILED',
      failure: 'generation_rejected',
      posts: [
        {
          id: POST,
          channel: 'TELEGRAM',
          text: 'Out now.',
          hashtags: [],
          translations,
          maxLength: 1_500,
        },
        {
          id: 'p2',
          channel: 'TIKTOK',
          text: 'Hook.',
          hashtags: ['#a'],
          translations: [],
          maxLength: 600,
        },
      ],
    })
  })
})
