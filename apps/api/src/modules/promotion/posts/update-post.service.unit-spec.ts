import { beforeEach, describe, expect, it } from '@jest/globals'
import { type PrismaMock, prismaMock, resetPrismaMock } from '@test/mocks'
import { PostsViewService } from './posts-view.service'
import { UpdatePostService } from './update-post.service'

const ARTIST = 'a0000000-0000-7000-8000-000000000001'
const RELEASE = 'b0000000-0000-7000-8000-000000000001'
const PLAN = 'c0000000-0000-7000-8000-000000000001'
const STEP = 'd0000000-0000-7000-8000-000000000001'
const POST = 'e0000000-0000-7000-8000-000000000001'

describe('UpdatePostService', () => {
  let prisma: PrismaMock
  let service: UpdatePostService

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
    prisma.$transaction.mockResolvedValue([] as never)
    prisma.promotionPost.findFirst.mockResolvedValue({ channel: 'TIKTOK' } as never)
    service = new UpdatePostService(prisma, new PostsViewService(prisma))
  })

  const sentData = () => {
    const call = prisma.promotionPost.update.mock.calls[0]
    if (!call) throw new Error('update was not called')
    return call[0].data
  }

  it('looks up the post only within the step and reads its channel', async () => {
    await service.update(ARTIST, RELEASE, STEP, POST, { text: 'Hi' })
    expect(prisma.promotionPost.findFirst).toHaveBeenCalledWith({
      where: { id: POST, stepId: STEP },
      select: { channel: true },
    })
  })

  it('accepts a master exactly at its channel limit', async () => {
    await service.update(ARTIST, RELEASE, STEP, POST, { text: 'x'.repeat(600) })
    expect(prisma.promotionPost.update).toHaveBeenCalledTimes(1)
  })

  it('changes only the hashtags when no text is given', async () => {
    await service.update(ARTIST, RELEASE, STEP, POST, { hashtags: ['#afterglow'] })
    expect(sentData()).toStrictEqual({
      hashtags: ['#afterglow'],
      aiGenerated: false,
      revision: { increment: 1 },
    })
  })

  it('leaves the hashtags alone when only the text changes', async () => {
    await service.update(ARTIST, RELEASE, STEP, POST, { text: 'New master' })
    expect(sentData()).toStrictEqual({
      text: 'New master',
      aiGenerated: false,
      revision: { increment: 1 },
    })
  })
})
