import { SUPPORT_KNOWLEDGE_JOBS } from '@infra/queues/support-knowledge.queue'
import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals'
import { Logger } from '@nestjs/common'
import type { Job } from 'bullmq'
import { KnowledgeIngestConsumer } from './knowledge-ingest.consumer'
import type { IngestResult, KnowledgeIngestService } from './knowledge-ingest.service'

describe('KnowledgeIngestConsumer', () => {
  const result: IngestResult = { status: 'unchanged', collection: 'support_knowledge_x' }
  let ingest: jest.Mock<KnowledgeIngestService['ingest']>
  let consumer: KnowledgeIngestConsumer

  beforeEach(() => {
    ingest = jest.fn<KnowledgeIngestService['ingest']>().mockResolvedValue(result)
    consumer = new KnowledgeIngestConsumer({ ingest } as unknown as KnowledgeIngestService)
    jest.spyOn(Logger.prototype, 'warn').mockImplementation(() => undefined)
  })

  afterEach(() => {
    jest.restoreAllMocks()
  })

  it('runs the ingest for an ingest job and returns its result', async () => {
    const job = { name: SUPPORT_KNOWLEDGE_JOBS.INGEST } as Job

    await expect(consumer.process(job)).resolves.toBe(result)
    expect(ingest).toHaveBeenCalledTimes(1)
    expect(Logger.prototype.warn).not.toHaveBeenCalled()
  })

  it('ignores a job it does not know, with a warning', async () => {
    const job = { name: 'reindex-everything' } as Job

    await expect(consumer.process(job)).resolves.toBeUndefined()
    expect(ingest).not.toHaveBeenCalled()
    expect(Logger.prototype.warn).toHaveBeenCalledWith(
      expect.stringContaining('reindex-everything'),
    )
  })
})
