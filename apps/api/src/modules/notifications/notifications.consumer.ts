import { Processor, WorkerHost } from '@nestjs/bullmq'
import { Injectable, Logger } from '@nestjs/common'
import { type Job, UnrecoverableError } from 'bullmq'
import { NotificationLivePublisher } from './live/notification-live.publisher'
import {
  NOTIFICATION_JOBS,
  NOTIFICATIONS_QUEUE,
  parseFollowJob,
  parseFriendAcceptedJob,
  parseFriendRequestJob,
  parseNewReleaseJob,
  parseReleasePublishedJob,
} from './notifications.queue'
import { NotificationsService } from './notifications.service'

/**
 * Turns follow, friend and release events into notification rows (the work itself is idempotent)
 * and pushes the new rows to listeners' open streams.
 */
@Injectable()
@Processor(NOTIFICATIONS_QUEUE)
export class NotificationsConsumer extends WorkerHost {
  private readonly logger = new Logger(NotificationsConsumer.name)

  constructor(
    private readonly notifications: NotificationsService,
    private readonly live: NotificationLivePublisher,
  ) {
    super()
  }

  async process(job: Job) {
    switch (job.name) {
      case NOTIFICATION_JOBS.FOLLOW: {
        const parsed = parseFollowJob(job.data)
        if (!parsed.success) throw new UnrecoverableError(`Malformed ${job.name} job ${job.id}`)
        await this.live.created(await this.notifications.notifyFollow(parsed.data))
        return
      }
      case NOTIFICATION_JOBS.NEW_RELEASE: {
        const parsed = parseNewReleaseJob(job.data)
        if (!parsed.success) throw new UnrecoverableError(`Malformed ${job.name} job ${job.id}`)
        await this.live.created(await this.notifications.notifyNewRelease(parsed.data))
        return
      }
      case NOTIFICATION_JOBS.RELEASE_PUBLISHED: {
        const parsed = parseReleasePublishedJob(job.data)
        if (!parsed.success) throw new UnrecoverableError(`Malformed ${job.name} job ${job.id}`)
        await this.live.created(await this.notifications.notifyReleasePublished(parsed.data))
        return
      }
      case NOTIFICATION_JOBS.FRIEND_REQUEST: {
        const parsed = parseFriendRequestJob(job.data)
        if (!parsed.success) throw new UnrecoverableError(`Malformed ${job.name} job ${job.id}`)
        await this.live.created(await this.notifications.notifyFriendRequest(parsed.data))
        return
      }
      case NOTIFICATION_JOBS.FRIEND_ACCEPTED: {
        const parsed = parseFriendAcceptedJob(job.data)
        if (!parsed.success) throw new UnrecoverableError(`Malformed ${job.name} job ${job.id}`)
        await this.live.created(await this.notifications.notifyFriendAccepted(parsed.data))
        return
      }
      default:
        this.logger.warn(`Ignoring unknown notifications job ${job.name}`)
    }
  }
}
