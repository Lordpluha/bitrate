import { PrismaModule } from '@infra/prisma/prisma.module'
import { AUDIT_RETENTION_QUEUE } from '@infra/queues/audit-retention.queue'
import { BullModule } from '@nestjs/bullmq'
import { Module } from '@nestjs/common'
import { AuditRetentionConsumer } from './audit-retention.consumer'

/** The scheduled audit sweep; only the public API process imports it. */
@Module({
  imports: [PrismaModule, BullModule.registerQueue({ name: AUDIT_RETENTION_QUEUE })],
  providers: [AuditRetentionConsumer],
})
export class AuditRetentionModule {}
