import { PrismaModule } from '@infra/prisma/prisma.module'
import { StorageCoreModule } from '@infra/storage/storage-core.module'
import { NotificationsQueueModule } from '@modules/notifications'
import { PlaybackSessionsModule } from '@modules/tracks/playback'
import { Module } from '@nestjs/common'
import { AccountPurgeService } from './account-purge.service'

/** Service only, so the operator process can use it without hosting the scheduled sweep. */
@Module({
  imports: [PrismaModule, StorageCoreModule, PlaybackSessionsModule, NotificationsQueueModule],
  providers: [AccountPurgeService],
  exports: [AccountPurgeService],
})
export class AccountPurgeModule {}
