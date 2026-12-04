import {
  SUPPORT_KNOWLEDGE_INGEST_EVERY_MS,
  SUPPORT_KNOWLEDGE_INGEST_SCHEDULER_ID,
  SUPPORT_KNOWLEDGE_JOB_OPTIONS,
  SUPPORT_KNOWLEDGE_JOBS,
  SUPPORT_KNOWLEDGE_QUEUE,
} from '@infra/queues/support-knowledge.queue'
import { InjectQueue } from '@nestjs/bullmq'
import { Injectable, Logger, type OnApplicationBootstrap } from '@nestjs/common'
import type { Queue } from 'bullmq'

/**
 * Keeps the support knowledge index current. One ingest at start, so a deploy that changes the
 * bundled help articles updates the index right away, and a recurring one, so an index lost with
 * its Qdrant pod (pod-local storage) is rebuilt without waiting for the next API restart. An
 * unchanged run costs one alias lookup; the consumer runs one ingest at a time.
 */
@Injectable()
export class KnowledgeIngestScheduler implements OnApplicationBootstrap {
  private readonly logger = new Logger(KnowledgeIngestScheduler.name)

  constructor(@InjectQueue(SUPPORT_KNOWLEDGE_QUEUE) private readonly queue: Queue) {}

  async onApplicationBootstrap() {
    // The assistant is not on the critical path: a Redis hiccup must not stop the API.
    try {
      await this.queue.add(SUPPORT_KNOWLEDGE_JOBS.INGEST, {}, SUPPORT_KNOWLEDGE_JOB_OPTIONS)
    } catch (error: unknown) {
      this.logger.warn(`Could not enqueue the support knowledge ingest: ${String(error)}`)
    }
    try {
      await this.queue.upsertJobScheduler(
        SUPPORT_KNOWLEDGE_INGEST_SCHEDULER_ID,
        { every: SUPPORT_KNOWLEDGE_INGEST_EVERY_MS },
        { name: SUPPORT_KNOWLEDGE_JOBS.INGEST, data: {}, opts: SUPPORT_KNOWLEDGE_JOB_OPTIONS },
      )
    } catch (error: unknown) {
      this.logger.warn(`Could not schedule the support knowledge ingest: ${String(error)}`)
    }
  }
}
