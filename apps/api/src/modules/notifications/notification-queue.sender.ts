import type { Queue } from 'bullmq'
import type { NotificationSender } from './notification-outbox-relay.service'
import { NOTIFICATION_JOB_OPTIONS, NOTIFICATION_JOBS } from './notifications.queue'

/** Hands events to the BullMQ queue this API consumes itself: notifications-service is not in use. */
export class NotificationQueueSender implements NotificationSender {
  constructor(private readonly queue: Queue) {}

  async send(name: string, payload: unknown, id: string) {
    // the cascade already removed the account's notifications
    if (name === NOTIFICATION_JOBS.USER_PURGED) return
    await this.queue.add(name, payload, { ...NOTIFICATION_JOB_OPTIONS, jobId: id })
  }
}
