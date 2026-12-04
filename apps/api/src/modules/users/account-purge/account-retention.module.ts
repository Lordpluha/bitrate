import { PrismaModule } from '@infra/prisma/prisma.module'
import { ACCOUNT_PURGE_QUEUE } from '@infra/queues/account-purge.queue'
import { BullModule } from '@nestjs/bullmq'
import { Module } from '@nestjs/common'
import { AccountPurgeConsumer } from './account-purge.consumer'
import { AccountPurgeModule } from './account-purge.module'

/** The scheduled sweep; only the public API process imports it. */
@Module({
  imports: [
    PrismaModule,
    AccountPurgeModule,
    BullModule.registerQueue({ name: ACCOUNT_PURGE_QUEUE }),
  ],
  providers: [AccountPurgeConsumer],
})
export class AccountRetentionModule {}
