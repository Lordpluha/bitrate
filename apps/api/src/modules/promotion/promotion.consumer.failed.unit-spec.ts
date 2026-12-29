import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals'
import { Logger } from '@nestjs/common'
import { UnrecoverableError } from 'bullmq'
import { IDS, job, makeConsumer } from './promotion.consumer.fixtures'
import { PROMOTION_ERRORS } from './promotion.errors'
import { PROMOTION_JOBS } from './promotion.queue'

const FAILURE = PROMOTION_ERRORS.GENERATION_UNAVAILABLE
const boom = new Error('boom')

const failedPlanJob = (attemptsMade: number, attempts?: number) =>
  job({ name: PROMOTION_JOBS.GENERATE_PLAN, data: { planId: IDS.plan }, attemptsMade, attempts })

describe('PromotionConsumer.onFailed', () => {
  let error: jest.SpiedFunction<Logger['error']>

  beforeEach(() => {
    error = jest.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined)
  })

  afterEach(() => {
    jest.restoreAllMocks()
  })

  it('does nothing without a job', async () => {
    const m = makeConsumer()
    await expect(m.consumer.onFailed(undefined, boom)).resolves.toBeUndefined()
    expect(error).not.toHaveBeenCalled()
  })

  it('leaves the plan generating while a retry is still due', async () => {
    const m = makeConsumer()
    await m.consumer.onFailed(failedPlanJob(1, 2), boom)
    expect(m.plans.fail).not.toHaveBeenCalled()
    expect(error).not.toHaveBeenCalled()
  })

  it('settles the plan as failed on the final attempt', async () => {
    const m = makeConsumer()
    await m.consumer.onFailed(failedPlanJob(2, 2), boom)
    expect(m.plans.fail).toHaveBeenCalledWith(IDS.plan, FAILURE)
    expect(error).toHaveBeenCalledTimes(1)
  })

  it('treats a job without an attempts option as a single attempt', async () => {
    const m = makeConsumer()
    await m.consumer.onFailed(failedPlanJob(1), boom)
    expect(m.plans.fail).toHaveBeenCalledWith(IDS.plan, FAILURE)
  })

  it('settles at once when the error is unrecoverable', async () => {
    const m = makeConsumer()
    await m.consumer.onFailed(failedPlanJob(1, 2), new UnrecoverableError('bad'))
    expect(m.plans.fail).toHaveBeenCalledWith(IDS.plan, FAILURE)
  })

  it('settles the step of a failed generate-posts job', async () => {
    const m = makeConsumer()
    const failed = job({
      name: PROMOTION_JOBS.GENERATE_POSTS,
      data: { stepId: IDS.step },
      attemptsMade: 1,
    })
    await m.consumer.onFailed(failed, boom)
    expect(m.posts.fail).toHaveBeenCalledWith(IDS.step, FAILURE)
    expect(m.plans.fail).not.toHaveBeenCalled()
    expect(m.translations.fail).not.toHaveBeenCalled()
    expect(m.steps.fail).not.toHaveBeenCalled()
  })

  it('settles the translation of a failed translate-post job', async () => {
    const m = makeConsumer()
    const data = { translationId: IDS.translation }
    await m.consumer.onFailed(
      job({ name: PROMOTION_JOBS.TRANSLATE_POST, data, attemptsMade: 1 }),
      boom,
    )
    expect(m.translations.fail).toHaveBeenCalledWith(IDS.translation)
    expect(m.plans.fail).not.toHaveBeenCalled()
    expect(m.posts.fail).not.toHaveBeenCalled()
    expect(m.steps.fail).not.toHaveBeenCalled()
  })

  it('settles the step of a failed regenerate-step job', async () => {
    const m = makeConsumer()
    const failed = job({
      name: PROMOTION_JOBS.REGENERATE_STEP,
      data: { stepId: IDS.step },
      attemptsMade: 1,
    })
    await m.consumer.onFailed(failed, boom)
    expect(m.steps.fail).toHaveBeenCalledWith(IDS.step, FAILURE)
    expect(m.plans.fail).not.toHaveBeenCalled()
    expect(m.posts.fail).not.toHaveBeenCalled()
    expect(m.translations.fail).not.toHaveBeenCalled()
  })

  it('touches nothing for a failed job of an unknown kind', async () => {
    const m = makeConsumer()
    await m.consumer.onFailed(
      job({ name: 'mystery', data: { stepId: IDS.step }, attemptsMade: 1 }),
      boom,
    )
    expect(m.plans.fail).not.toHaveBeenCalled()
    expect(m.posts.fail).not.toHaveBeenCalled()
    expect(m.translations.fail).not.toHaveBeenCalled()
    expect(m.steps.fail).not.toHaveBeenCalled()
  })

  it.each([
    PROMOTION_JOBS.GENERATE_PLAN,
    PROMOTION_JOBS.GENERATE_POSTS,
    PROMOTION_JOBS.TRANSLATE_POST,
    PROMOTION_JOBS.REGENERATE_STEP,
  ])('cannot settle anything for a malformed %s payload', async (name) => {
    const m = makeConsumer()
    await m.consumer.onFailed(job({ name, data: { id: 'nope' }, attemptsMade: 1 }), boom)
    expect(m.plans.fail).not.toHaveBeenCalled()
    expect(m.posts.fail).not.toHaveBeenCalled()
    expect(m.translations.fail).not.toHaveBeenCalled()
    expect(m.steps.fail).not.toHaveBeenCalled()
  })
})
