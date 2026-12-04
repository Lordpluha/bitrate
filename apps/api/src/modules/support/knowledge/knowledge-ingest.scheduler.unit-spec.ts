import {
  SUPPORT_KNOWLEDGE_INGEST_EVERY_MS,
  SUPPORT_KNOWLEDGE_INGEST_SCHEDULER_ID,
  SUPPORT_KNOWLEDGE_JOB_OPTIONS,
  SUPPORT_KNOWLEDGE_JOBS,
} from '@infra/queues/support-knowledge.queue'
import { beforeEach, describe, expect, it, jest } from '@jest/globals'
import type { Queue } from 'bullmq'
import { KnowledgeIngestScheduler } from './knowledge-ingest.scheduler'

describe('KnowledgeIngestScheduler', () => {
  let queue: jest.Mocked<Pick<Queue, 'add' | 'upsertJobScheduler'>>
  let scheduler: KnowledgeIngestScheduler

  beforeEach(() => {
    queue = {
      add: jest.fn().mockResolvedValue(undefined as never),
      upsertJobScheduler: jest.fn().mockResolvedValue(undefined as never),
    } as never
    scheduler = new KnowledgeIngestScheduler(queue as never)
  })

  it('ingests at start, so a deploy that changes the help articles updates the index', async () => {
    await scheduler.onApplicationBootstrap()

    expect(queue.add).toHaveBeenCalledWith(
      SUPPORT_KNOWLEDGE_JOBS.INGEST,
      {},
      SUPPORT_KNOWLEDGE_JOB_OPTIONS,
    )
  })

  it('keeps ingesting on a schedule, so an index lost with its Qdrant pod comes back', async () => {
    await scheduler.onApplicationBootstrap()

    expect(queue.upsertJobScheduler).toHaveBeenCalledWith(
      SUPPORT_KNOWLEDGE_INGEST_SCHEDULER_ID,
      { every: SUPPORT_KNOWLEDGE_INGEST_EVERY_MS },
      { name: SUPPORT_KNOWLEDGE_JOBS.INGEST, data: {}, opts: SUPPORT_KNOWLEDGE_JOB_OPTIONS },
    )
  })

  it('still schedules when the start-up ingest cannot be queued', async () => {
    queue.add.mockRejectedValue(new Error('redis down') as never)

    await scheduler.onApplicationBootstrap()

    expect(queue.upsertJobScheduler).toHaveBeenCalled()
  })

  it('does not stop the API when Redis refuses both', async () => {
    queue.add.mockRejectedValue(new Error('redis down') as never)
    queue.upsertJobScheduler.mockRejectedValue(new Error('redis down') as never)

    await expect(scheduler.onApplicationBootstrap()).resolves.toBeUndefined()
  })
})
