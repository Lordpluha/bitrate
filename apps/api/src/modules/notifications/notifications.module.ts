import {
  NotificationsProducer as NotificationClient,
  NotificationClientModule,
} from '@bitrate/notification-client'
import type { AppConfig } from '@common/config'
import { PrismaModule } from '@infra/prisma/prisma.module'
import { PrismaService } from '@infra/prisma/prisma.service'
import { BullModule, getQueueToken } from '@nestjs/bullmq'
import { Module } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import type { Queue } from 'bullmq'
import { NotificationEventsSender } from './notification-events.sender'
import { NOTIFICATION_SENDER, NotificationOutboxRelay } from './notification-outbox-relay.service'
import { NotificationQueueSender } from './notification-queue.sender'
import { NotificationsConsumer } from './notifications.consumer'
import { NOTIFICATIONS_QUEUE } from './notifications.queue'
import { NotificationsService } from './notifications.service'

/**
 * Sends the recorded notification events, in the public API process only. With `RABBITMQ_URL` set
 * they go to notifications-service; without it to the BullMQ queue, which this module consumes to
 * write the rows itself.
 */
@Module({
  imports: [
    PrismaModule,
    BullModule.registerQueue({ name: NOTIFICATIONS_QUEUE }),
    NotificationClientModule.registerAsync({
      inject: [ConfigService],
      // The client connects on its first event, so without RABBITMQ_URL the empty url is never used.
      useFactory: (config: ConfigService<AppConfig>) => ({ url: config.get('RABBITMQ_URL') ?? '' }),
    }),
  ],
  providers: [
    NotificationsService,
    NotificationsConsumer,
    NotificationOutboxRelay,
    {
      provide: NOTIFICATION_SENDER,
      inject: [
        ConfigService,
        getQueueToken(NOTIFICATIONS_QUEUE),
        PrismaService,
        NotificationClient,
      ],
      useFactory: (
        config: ConfigService<AppConfig>,
        queue: Queue,
        prisma: PrismaService,
        client: NotificationClient,
      ) =>
        config.get('RABBITMQ_URL')
          ? new NotificationEventsSender(prisma, client)
          : new NotificationQueueSender(queue),
    },
  ],
})
export class NotificationsModule {}
