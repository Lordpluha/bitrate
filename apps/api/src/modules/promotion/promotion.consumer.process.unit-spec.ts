import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals'
import { Logger } from '@nestjs/common'
import { UnrecoverableError } from 'bullmq'
import { IDS, job, makeConsumer } from './promotion.consumer.fixtures'
import { PROMOTION_JOBS } from './promotion.queue'

describe('PromotionConsumer.process', () => {
  let warn: jest.SpiedFunction<Logger['warn']>

  beforeEach(() => {
    warn = jest.spyOn(Logger.prototype, 'warn').mockImplementation(() => undefined)
  })

  afterEach(() => {
    jest.restoreAllMocks()
  })

  it('fills a plan for a generate-plan job', async () => {
    const m = makeConsumer()
    await m.consumer.process(
      job({ name: PROMOTION_JOBS.GENERATE_PLAN, data: { planId: IDS.plan } }),
    )
    expect(m.plans.generate).toHaveBeenCalledWith(IDS.plan)
    expect(m.posts.generate).not.toHaveBeenCalled()
    expect(warn).not.toHaveBeenCalled()
  })

  it('writes posts for a generate-posts job', async () => {
    const m = makeConsumer()
    await m.consumer.process(
      job({ name: PROMOTION_JOBS.GENERATE_POSTS, data: { stepId: IDS.step } }),
    )
    expect(m.posts.generate).toHaveBeenCalledWith(IDS.step)
    expect(m.translations.run).not.toHaveBeenCalled()
    expect(m.plans.generate).not.toHaveBeenCalled()
  })

  it('runs the translation for a translate-post job', async () => {
    const m = makeConsumer()
    await m.consumer.process(
      job({ name: PROMOTION_JOBS.TRANSLATE_POST, data: { translationId: IDS.translation } }),
    )
    expect(m.translations.run).toHaveBeenCalledWith(IDS.translation)
    expect(m.steps.regenerate).not.toHaveBeenCalled()
  })

  it("regenerates a step with the artist's hint", async () => {
    const m = makeConsumer()
    await m.consumer.process(
      job({ name: PROMOTION_JOBS.REGENERATE_STEP, data: { stepId: IDS.step, hint: 'shorter' } }),
    )
    expect(m.steps.regenerate).toHaveBeenCalledWith(IDS.step, 'shorter')
    expect(warn).not.toHaveBeenCalled()
  })

  it('ignores an unknown job without touching any service', async () => {
    const m = makeConsumer()
    await expect(m.consumer.process(job({ name: 'mystery', data: {} }))).resolves.toBeUndefined()
    expect(warn).toHaveBeenCalledTimes(1)
    expect(m.plans.generate).not.toHaveBeenCalled()
    expect(m.posts.generate).not.toHaveBeenCalled()
    expect(m.translations.run).not.toHaveBeenCalled()
    expect(m.steps.regenerate).not.toHaveBeenCalled()
  })

  it.each([
    PROMOTION_JOBS.GENERATE_PLAN,
    PROMOTION_JOBS.GENERATE_POSTS,
    PROMOTION_JOBS.TRANSLATE_POST,
    PROMOTION_JOBS.REGENERATE_STEP,
  ])('stops retrying a malformed %s payload', async (name) => {
    const m = makeConsumer()
    await expect(
      m.consumer.process(job({ name, data: { planId: 'nope' } })),
    ).rejects.toBeInstanceOf(UnrecoverableError)
    expect(m.plans.generate).not.toHaveBeenCalled()
    expect(m.posts.generate).not.toHaveBeenCalled()
    expect(m.translations.run).not.toHaveBeenCalled()
    expect(m.steps.regenerate).not.toHaveBeenCalled()
  })
})
