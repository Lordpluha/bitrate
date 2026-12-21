import { describe, expect, it } from '@jest/globals'
import {
  SUPPORT_KNOWLEDGE_INGEST_EVERY_MS,
  SUPPORT_KNOWLEDGE_JOB_OPTIONS,
} from './support-knowledge.queue'

describe('support-knowledge queue', () => {
  it('checks the index every fifteen minutes', () => {
    expect(SUPPORT_KNOWLEDGE_INGEST_EVERY_MS).toBe(900_000)
  })

  it('retries with exponential backoff and bounds retained jobs', () => {
    expect(SUPPORT_KNOWLEDGE_JOB_OPTIONS).toEqual({
      attempts: 5,
      backoff: { type: 'exponential', delay: 30_000 },
      removeOnComplete: { age: 86_400, count: 100 },
      removeOnFail: { age: 604_800, count: 100 },
    })
  })
})
