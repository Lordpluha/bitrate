import { PrismaService } from '@infra/prisma/prisma.service'
import {
  ACCOUNT_PURGE_EVERY_MS,
  ACCOUNT_PURGE_JOB,
  ACCOUNT_PURGE_QUEUE,
  ACCOUNT_PURGE_SCHEDULER_ID,
} from '@infra/queues/account-purge.queue'
import { InjectQueue, Processor, WorkerHost } from '@nestjs/bullmq'
import { Injectable, Logger, type OnModuleInit } from '@nestjs/common'
import type { Job, Queue } from 'bullmq'
import { ACCEPTANCE_RETENTION_YEARS, ACCOUNT_GRACE_MS } from './account-purge.policy'
import { AccountPurgeService } from './account-purge.service'

/** Deletes accounts past their grace period on a schedule (an upsert: one schedule per cluster). */
@Injectable()
@Processor(ACCOUNT_PURGE_QUEUE)
export class AccountPurgeConsumer extends WorkerHost implements OnModuleInit {
  private readonly logger = new Logger(AccountPurgeConsumer.name)

  constructor(
    private readonly prisma: PrismaService,
    private readonly accounts: AccountPurgeService,
    @InjectQueue(ACCOUNT_PURGE_QUEUE) private readonly queue: Queue,
  ) {
    super()
  }

  async onModuleInit() {
    await this.queue.upsertJobScheduler(
      ACCOUNT_PURGE_SCHEDULER_ID,
      { every: ACCOUNT_PURGE_EVERY_MS },
      { name: ACCOUNT_PURGE_JOB, opts: { removeOnComplete: 100, removeOnFail: 500 } },
    )
  }

  async process(job: Job) {
    if (job.name !== ACCOUNT_PURGE_JOB) {
      this.logger.warn(`Ignoring unknown account-purge job ${job.name}`)
      return
    }
    const where = { deletedAt: { lt: new Date(Date.now() - ACCOUNT_GRACE_MS) } }
    const due = await this.prisma.user.findMany({ where, select: { id: true } })
    let purged = 0
    let failed = 0
    for (const { id } of due) {
      try {
        if (await this.accounts.purge({ userId: id, where })) purged += 1
      } catch (error) {
        /* One broken account must not keep the others past their deadline. */
        failed += 1
        this.logger.error(`Could not purge account ${id}`, error)
      }
    }
    if (purged > 0) this.logger.log(`Permanently deleted ${purged} accounts`)

    const cutoff = new Date()
    cutoff.setUTCFullYear(cutoff.getUTCFullYear() - ACCEPTANCE_RETENTION_YEARS)
    await this.prisma.legalAcceptance.deleteMany({ where: { accountDeletedAt: { lt: cutoff } } })

    if (failed > 0) throw new Error(`${failed} accounts could not be purged`)
  }
}
