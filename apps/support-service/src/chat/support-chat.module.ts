import { Module } from '@nestjs/common'
import { SupportChatService } from './support-chat.service.js'
import { SupportConversationsController } from './support-conversations.controller.js'
import { SupportConversationsService } from './support-conversations.service.js'
import { SupportTurnService } from './support-turn.service.js'
import { supportTurnDepsProvider } from './support-turn-deps.provider.js'

/** The support assistant's web chat (#571). */
@Module({
  controllers: [SupportConversationsController],
  providers: [
    supportTurnDepsProvider,
    SupportTurnService,
    SupportConversationsService,
    SupportChatService,
  ],
  /** The messenger adapters run the same turns. */
  exports: [SupportConversationsService, SupportTurnService],
})
export class SupportChatModule {}
