import { Injectable, Logger } from '@nestjs/common'
import { Cron, CronExpression } from '@nestjs/schedule'
import { LeaseService } from '../lease/lease.service.js'
import { PrismaService } from '../prisma/prisma.service.js'
import { purgeExpiredConversations } from './purge-expired-conversations.js'
import { purgeExpiredRecords } from './purge-expired-records.js'

const LEASE_SECONDS = 10 * 60

/** Purges expired conversations and short-lived rows; a failed run is made up by the next one. */
@Injectable()
export class SupportRetentionScheduler {
  private readonly logger = new Logger(SupportRetentionScheduler.name)

  constructor(
    private readonly prisma: PrismaService,
    private readonly leases: LeaseService,
  ) {}

  @Cron(CronExpression.EVERY_6_HOURS)
  async purge() {
    try {
      const release = await this.leases.acquire('schedule:retention', LEASE_SECONDS)
      if (!release) return
      try {
        const deleted = await purgeExpiredConversations(this.prisma)
        if (deleted > 0) this.logger.log(`Deleted ${deleted} expired support conversations`)
        await purgeExpiredRecords(this.prisma)
      } finally {
        await release()
      }
    } catch (error: unknown) {
      this.logger.error('Support retention failed, the next run repeats it', error)
    }
  }
}
