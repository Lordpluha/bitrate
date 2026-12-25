import { describe, expect, it } from '@jest/globals'
import {
  PROMOTION_JOB_OPTIONS,
  parseGeneratePlanJob,
  parseGeneratePostsJob,
  parseRegenerateStepJob,
  parseTranslatePostJob,
} from './promotion.queue'

const ID = '0199aee0-0000-7000-8000-000000000001'

describe('promotion job payloads', () => {
  it('reads a plan job with its plan id', () => {
    expect(parseGeneratePlanJob({ planId: ID })).toEqual({ success: true, data: { planId: ID } })
  })

  it.each([{}, { planId: 'not-a-uuid' }, null])('refuses a plan job without a valid id', (data) => {
    expect(parseGeneratePlanJob(data).success).toBe(false)
  })

  it('reads a posts job with its step id', () => {
    expect(parseGeneratePostsJob({ stepId: ID })).toEqual({ success: true, data: { stepId: ID } })
  })

  it.each([{}, { stepId: 'not-a-uuid' }])('refuses a posts job without a valid id', (data) => {
    expect(parseGeneratePostsJob(data).success).toBe(false)
  })

  it('reads a translation job with its translation id', () => {
    expect(parseTranslatePostJob({ translationId: ID })).toEqual({
      success: true,
      data: { translationId: ID },
    })
  })

  it.each([{}, { translationId: 'not-a-uuid' }])(
    'refuses a translation job without a valid id',
    (data) => {
      expect(parseTranslatePostJob(data).success).toBe(false)
    },
  )

  it('reads a regenerate job with and without a short hint', () => {
    expect(parseRegenerateStepJob({ stepId: ID })).toEqual({ success: true, data: { stepId: ID } })
    expect(parseRegenerateStepJob({ stepId: ID, hint: 'more upbeat' })).toEqual({
      success: true,
      data: { stepId: ID, hint: 'more upbeat' },
    })
  })

  it('accepts a hint of exactly 200 characters', () => {
    expect(parseRegenerateStepJob({ stepId: ID, hint: 'a'.repeat(200) }).success).toBe(true)
  })

  it.each([{}, { stepId: 'not-a-uuid' }, { stepId: ID, hint: 'a'.repeat(201) }])(
    'refuses an invalid regenerate job',
    (data) => {
      expect(parseRegenerateStepJob(data).success).toBe(false)
    },
  )
})

describe('PROMOTION_JOB_OPTIONS', () => {
  it('retries once with backoff and keeps finished jobs bounded', () => {
    expect(PROMOTION_JOB_OPTIONS).toEqual({
      attempts: 2,
      backoff: { type: 'exponential', delay: 5_000 },
      removeOnComplete: { age: 86_400, count: 1_000 },
      removeOnFail: { age: 604_800, count: 1_000 },
    })
  })
})
