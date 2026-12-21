import { describe, expect, it } from '@jest/globals'
import { TELEGRAM_SEND_JOB_OPTIONS, TELEGRAM_UPDATE_JOB_OPTIONS } from './support-telegram.queue'

describe('support-telegram queue', () => {
  it('drops a finished update at once, keeps a failed one for a day and retries it three times', () => {
    expect(TELEGRAM_UPDATE_JOB_OPTIONS).toEqual({
      removeOnComplete: true,
      removeOnFail: { age: 86_400 },
      attempts: 3,
      backoff: { type: 'exponential', delay: 2_000 },
    })
  })

  it('drops a sent message at once, keeps a failed one for a day and retries it five times', () => {
    expect(TELEGRAM_SEND_JOB_OPTIONS).toEqual({
      removeOnComplete: true,
      removeOnFail: { age: 86_400 },
      attempts: 5,
      backoff: { type: 'exponential', delay: 5_000 },
    })
  })
})
