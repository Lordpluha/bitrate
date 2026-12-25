import { InjectQueue, Processor, WorkerHost } from '@nestjs/bullmq'
import { Injectable, Logger, type OnModuleInit } from '@nestjs/common'
import type { Job, Queue } from 'bullmq'
import { TrackSimilarityService } from './track-similarity.service'

export const TRACK_SIMILARITY_QUEUE = 'track-similarity'
export const TRACK_SIMILARITY_JOB = 'rebuild'
export const TRACK_SIMILARITY_SCHEDULER_ID = 'track-similarity-nightly'
/** At 03:00 UTC, when listening is lowest. */
export const TRACK_SIMILARITY_CRON = '0 3 * * *'

/**
 * Rebuilds co-listening similarity every night. One job scheduler (an upsert, so restarts and
 * several API instances keep a single schedule) enqueues the job. A rebuild replaces the whole
 * table, so a retried or duplicated run is harmless.
 */
@Injectable()
@Processor(TRACK_SIMILARITY_QUEUE)
export class TrackSimilarityConsumer extends WorkerHost implements OnModuleInit {
  private readonly logger = new Logger(TrackSimilarityConsumer.name)

  constructor(
    private readonly similarity: TrackSimilarityService,
    @InjectQueue(TRACK_SIMILARITY_QUEUE) private readonly queue: Queue,
  ) {
    super()
  }

  async onModuleInit() {
    await this.queue.upsertJobScheduler(
      TRACK_SIMILARITY_SCHEDULER_ID,
      { pattern: TRACK_SIMILARITY_CRON, tz: 'UTC' },
      { name: TRACK_SIMILARITY_JOB, opts: { removeOnComplete: 30, removeOnFail: 100 } },
    )
  }

  async process(job: Job) {
    if (job.name !== TRACK_SIMILARITY_JOB) {
      this.logger.warn(`Ignoring unknown track-similarity job ${job.name}`)
      return
    }
    const started = Date.now()
    const stored = await this.similarity.rebuild()
    this.logger.log(`Rebuilt track similarity: ${stored} rows in ${Date.now() - started} ms`)
  }
}
