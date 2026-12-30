import { Module } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import { ClientProxyFactory, Transport } from '@nestjs/microservices'
import { SupportChatModule } from '../chat/support-chat.module.js'
import type { Env } from '../config/env.schema.js'
import { SUPPORT_EXCHANGE } from '../config/rabbitmq.config.js'
import { SupportTelegramConsumer } from './support-telegram.consumer.js'
import { SupportTelegramController } from './support-telegram.controller.js'
import { SupportTelegramService } from './support-telegram.service.js'
import { TelegramOutboxRelay } from './telegram-outbox-relay.service.js'
import { SUPPORT_BROKER, TelegramPublisher } from './telegram-publisher.js'
import { TelegramSender } from './telegram-sender.service.js'

/** The support assistant's Telegram channel (#574). */
@Module({
  imports: [SupportChatModule],
  controllers: [SupportTelegramController, SupportTelegramConsumer],
  providers: [
    SupportTelegramService,
    TelegramSender,
    TelegramPublisher,
    TelegramOutboxRelay,
    {
      provide: SUPPORT_BROKER,
      inject: [ConfigService],
      useFactory: (config: ConfigService<Env, true>) =>
        ClientProxyFactory.create({
          transport: Transport.RMQ,
          options: {
            urls: [config.get('RABBITMQ_URL', { infer: true })],
            exchange: SUPPORT_EXCHANGE,
            wildcards: true,
            persistent: true,
          },
        }),
    },
  ],
})
export class SupportTelegramModule {}
