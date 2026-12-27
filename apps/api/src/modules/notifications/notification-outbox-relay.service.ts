import { MetricsService } from '@infra/observability/metrics.service'
import { PrismaService } from '@infra/prisma/prisma.service'
import {
  Inject,
  Injectable,
  Logger,
  type OnApplicationBootstrap,
  type OnModuleDestroy,
} from '@nestjs/common'

/** Where the relay sends events: BullMQ, or RabbitMQ once `RABBITMQ_URL` is set. */
export type NotificationSender = {
  /** Rejects when the event was not taken. The same `id` may come twice. */
  send(name: string, payload: unknown, id: string): Promise<void>
}

/** Injection token of the {@link NotificationSender} in use. */
export const NOTIFICATION_SENDER = Symbol('NOTIFICATION_SENDER')

const POLL_MS = 1_000
const RETRY_BASE_MS = 30_000
const RETRY_MAX_MS = 300_000

/**
 * Sends the events `NotificationsProducer` stored, at least once and oldest first. Taking an event
 * puts it off instead of locking it, so a crash or a failed attempt simply lets it come up again.
 */
@Injectable()
export class NotificationOutboxRelay implements OnApplicationBootstrap, OnModuleDestroy {
  private readonly logger = new Logger(NotificationOutboxRelay.name)
  private timer?: NodeJS.Timeout
  private running = Promise.resolve()
  private stopped = false

  constructor(
    private readonly prisma: PrismaService,
    @Inject(NOTIFICATION_SENDER) private readonly sender: NotificationSender,
    private readonly metrics: MetricsService,
  ) {}

  onApplicationBootstrap() {
    this.running = this.run()
  }

  async onModuleDestroy() {
    this.stopped = true
    clearTimeout(this.timer)
    await this.running
  }

  private async run() {
    try {
      while (!this.stopped && (await this.sendNext()));
    } catch (error) {
      this.logger.warn(
        `Could not send a notification event, will retry: ${error instanceof Error ? error.message : String(error)}`,
      )
    }
    await this.reportAge()
    if (this.stopped) return
    this.timer = setTimeout(() => {
      this.running = this.run()
    }, POLL_MS).unref()
  }

  /** @returns false when nothing is due. */
  private async sendNext() {
    const now = Date.now()
    const event = await this.prisma.notificationOutbox.findFirst({
      where: { availableAt: { lte: new Date(now) } },
      orderBy: { availableAt: 'asc' },
    })
    if (!event) return false
    const delay = Math.min(RETRY_BASE_MS * 2 ** event.attempts, RETRY_MAX_MS)
    const { count } = await this.prisma.notificationOutbox.updateMany({
      where: { id: event.id, availableAt: event.availableAt },
      data: { attempts: { increment: 1 }, availableAt: new Date(now + delay) },
    })
    // another replica took it
    if (count === 0) return true
    await this.sender.send(event.name, event.payload, event.id)
    await this.prisma.notificationOutbox.deleteMany({ where: { id: event.id } })
    return true
  }

  private async reportAge() {
    try {
      const oldest = await this.prisma.notificationOutbox.findFirst({
        orderBy: { createdAt: 'asc' },
        select: { createdAt: true },
      })
      this.metrics.setNotificationOutboxAge(oldest ? Date.now() - oldest.createdAt.getTime() : 0)
    } catch {
      // the database is down, which the failed attempt above already logged
    }
  }
}
