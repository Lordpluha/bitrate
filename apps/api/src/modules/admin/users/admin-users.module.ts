import { PrismaModule } from '@infra/prisma/prisma.module'
import { AdminAuthModule } from '@modules/admin-auth'
import { PlaybackSessionsModule } from '@modules/tracks/playback'
import { AccountPurgeModule } from '@modules/users/account-purge/account-purge.module'
import { Module } from '@nestjs/common'
import { AdminUserPurgeController } from './admin-user-purge.controller'
import { AdminUserPurgeService } from './admin-user-purge.service'
import { AdminUsersController } from './admin-users.controller'
import { AdminUsersService } from './admin-users.service'

@Module({
  imports: [PrismaModule, AdminAuthModule, PlaybackSessionsModule, AccountPurgeModule],
  controllers: [AdminUsersController, AdminUserPurgeController],
  providers: [AdminUsersService, AdminUserPurgeService],
})
export class AdminUsersModule {}
