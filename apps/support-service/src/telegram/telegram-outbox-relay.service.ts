import {
  Injectable,
  Logger,
  type OnApplicationBootstrap,
  type OnModuleDestroy,
} from '@nestjs/common'
import { MetricsService } from '../metrics/metrics.service.js'
import { PrismaService } from '../prisma/prisma.service.js'
import { telegramSendSchema } from './telegram-messages.js'
import { TelegramPublisher } from './telegram-publisher.js'

const POLL_MS = 1_000
const RETRY_BASE_MS = 30_000
const RETRY_MAX_MS = 300_000

/**
 * Publishes the rows of `TelegramOutbox`, at least once and oldest first. Taking a row puts it off
 * instead of locking it, so a crash or a failed attempt simply lets it come up again.
 */
@Injectable()
export class TelegramOutboxRelay implements OnApplicationBootstrap, OnModuleDestroy {
  private readonly logger = new Logger(TelegramOutboxRelay.name)
  private timer?: NodeJS.Timeout
  private running = Promise.resolve()
  private stopped = false

  constructor(
    private readonly prisma: PrismaService,
    private readonly publisher: TelegramPublisher,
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
        `Could not publish a Telegram message, will retry: ${error instanceof Error ? error.message : String(error)}`,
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
    const row = await this.prisma.telegramOutbox.findFirst({
      where: { availableAt: { lte: new Date(now) } },
      orderBy: [{ availableAt: 'asc' }, { id: 'asc' }],
    })
    if (!row) return false
    const delay = Math.min(RETRY_BASE_MS * 2 ** row.attempts, RETRY_MAX_MS)
    const { count } = await this.prisma.telegramOutbox.updateMany({
      where: { id: row.id, availableAt: row.availableAt },
      data: { attempts: { increment: 1 }, availableAt: new Date(now + delay) },
    })
    // another replica took it
    if (count === 0) return true
    await this.publisher.send(telegramSendSchema.parse(row.payload))
    await this.prisma.telegramOutbox.deleteMany({ where: { id: row.id } })
    return true
  }

  private async reportAge() {
    try {
      const oldest = await this.prisma.telegramOutbox.findFirst({
        orderBy: { createdAt: 'asc' },
        select: { createdAt: true },
      })
      this.metrics.setOutboxAge(oldest ? Date.now() - oldest.createdAt.getTime() : 0)
    } catch {
      // the database is down, which the failed attempt above already logged
    }
  }
}
