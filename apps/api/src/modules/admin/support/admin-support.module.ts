import { AdminAuthModule } from '@modules/admin-auth'
import { SupportInboxModule } from '@modules/support'
import { Module } from '@nestjs/common'
import { AdminSupportController } from './admin-support.controller'
import { AdminSupportKnowledgeGapsController } from './admin-support-knowledge-gaps.controller'

@Module({
  imports: [SupportInboxModule, AdminAuthModule],
  controllers: [AdminSupportController, AdminSupportKnowledgeGapsController],
})
export class AdminSupportModule {}
