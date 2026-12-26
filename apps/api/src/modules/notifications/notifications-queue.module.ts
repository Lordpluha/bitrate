import { Module } from '@nestjs/common'
import { NotificationsProducer } from './notifications.producer'

/**
 * The producer only — no queue, no consumer, no auth — so any process can record notification events
 * without loading the API's graph. `NotificationsModule` sends them on.
 */
@Module({
  providers: [NotificationsProducer],
  exports: [NotificationsProducer],
})
export class NotificationsQueueModule {}
