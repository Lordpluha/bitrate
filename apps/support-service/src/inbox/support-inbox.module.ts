import { Module } from '@nestjs/common'
import { SupportInboxController } from './support-inbox.controller.js'
import { SupportInboxService } from './support-inbox.service.js'
import { SupportKnowledgeGapsController } from './support-knowledge-gaps.controller.js'
import { SupportKnowledgeGapsService } from './support-knowledge-gaps.service.js'

/** The operators' side of support, called by the operator API over the internal port. */
@Module({
  controllers: [SupportInboxController, SupportKnowledgeGapsController],
  providers: [SupportInboxService, SupportKnowledgeGapsService],
})
export class SupportInboxModule {}
