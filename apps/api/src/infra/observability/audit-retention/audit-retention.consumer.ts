import { PrismaService } from '@infra/prisma/prisma.service'
import {
  AUDIT_RETENTION_EVERY_MS,
  AUDIT_RETENTION_JOB,
  AUDIT_RETENTION_QUEUE,
  AUDIT_RETENTION_SCHEDULER_ID,
} from '@infra/queues/audit-retention.queue'
import { InjectQueue, Processor, WorkerHost } from '@nestjs/bullmq'
import { Injectable, Logger, type OnModuleInit } from '@nestjs/common'
import type { Job, Queue } from 'bullmq'

/** How long audit rows, including their IP addresses, are kept. */
const AUDIT_RETENTION_MONTHS = 12

/** Deletes expired audit rows on a schedule (an upsert: one schedule per cluster). */
@Injectable()
@Processor(AUDIT_RETENTION_QUEUE)
export class AuditRetentionConsumer extends WorkerHost implements OnModuleInit {
  private readonly logger = new Logger(AuditRetentionConsumer.name)

  constructor(
    private readonly prisma: PrismaService,
    @InjectQueue(AUDIT_RETENTION_QUEUE) private readonly queue: Queue,
  ) {
    super()
  }

  async onModuleInit() {
    await this.queue.upsertJobScheduler(
      AUDIT_RETENTION_SCHEDULER_ID,
      { every: AUDIT_RETENTION_EVERY_MS },
      { name: AUDIT_RETENTION_JOB, opts: { removeOnComplete: 30, removeOnFail: 100 } },
    )
  }

  async process(job: Job) {
    if (job.name !== AUDIT_RETENTION_JOB) {
      this.logger.warn(`Ignoring unknown audit-retention job ${job.name}`)
      return
    }
    const cutoff = new Date()
    cutoff.setUTCMonth(cutoff.getUTCMonth() - AUDIT_RETENTION_MONTHS)
    const { count } = await this.prisma.auditLog.deleteMany({
      where: { createdAt: { lt: cutoff } },
    })
    if (count > 0) this.logger.log(`Deleted ${count} expired audit rows`)
  }
}
