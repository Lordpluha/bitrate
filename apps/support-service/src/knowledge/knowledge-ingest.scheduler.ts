import { Injectable, Logger, type OnApplicationBootstrap } from '@nestjs/common'
import { Interval } from '@nestjs/schedule'
import { LeaseService } from '../lease/lease.service.js'
import { KnowledgeIngestService } from './knowledge-ingest.service.js'

const KNOWLEDGE_INGEST_EVERY_MS = 15 * 60_000
/** Longer than a full rebuild takes, shorter than the interval. */
const LEASE_SECONDS = 10 * 60

/**
 * Keeps the support knowledge index current. One ingest at start, so a deploy that changes the
 * bundled help articles updates the index right away, and a recurring one, so an index lost with
 * its Qdrant pod (pod-local storage) is rebuilt without waiting for the next restart. An unchanged
 * run costs one alias lookup. One at a time: two concurrent rebuilds would race on the alias.
 */
@Injectable()
export class KnowledgeIngestScheduler implements OnApplicationBootstrap {
  private readonly logger = new Logger(KnowledgeIngestScheduler.name)

  constructor(
    private readonly knowledge: KnowledgeIngestService,
    private readonly leases: LeaseService,
  ) {}

  /** Not awaited: the chat must not wait for the index. */
  onApplicationBootstrap() {
    void this.ingest()
  }

  @Interval(KNOWLEDGE_INGEST_EVERY_MS)
  async ingest() {
    try {
      const release = await this.leases.acquire('schedule:knowledge', LEASE_SECONDS)
      if (!release) return
      try {
        await this.knowledge.ingest()
      } finally {
        await release()
      }
    } catch (error: unknown) {
      this.logger.error('Support knowledge ingest failed, the next run repeats it', error)
    }
  }
}
