import {
  NotificationsProducer as NotificationClient,
  NotificationClientModule,
} from '@bitrate/notification-client'
import type { AppConfig } from '@common/config'
import { PrismaModule } from '@infra/prisma/prisma.module'
import { PrismaService } from '@infra/prisma/prisma.service'
import { Module } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import { NotificationEventsSender } from './notification-events.sender'
import { NotificationOutboxRelay } from './notification-outbox-relay.service'

/** Sends the recorded notification events to notifications-service, in the public API process only. */
@Module({
  imports: [
    PrismaModule,
    NotificationClientModule.registerAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService<AppConfig>) => ({
        url: config.getOrThrow('RABBITMQ_URL'),
      }),
    }),
  ],
  providers: [
    NotificationOutboxRelay,
    {
      provide: NotificationEventsSender,
      inject: [PrismaService, NotificationClient],
      useFactory: (prisma: PrismaService, client: NotificationClient) =>
        new NotificationEventsSender(prisma, client),
    },
  ],
})
export class NotificationsModule {}
