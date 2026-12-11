import { REDIS_CLIENT } from '@infra/cache/cache.constants'
import { Inject, Injectable, Logger } from '@nestjs/common'
import type { Redis } from 'ioredis'

/**
 * Publishes live updates. Best effort by design: the database stays the source of truth and
 * clients re-read it on reconnect, so a Redis hiccup is logged and never fails the write.
 */
@Injectable()
export class RealtimePublisher {
  private readonly logger = new Logger(RealtimePublisher.name)

  constructor(@Inject(REDIS_CLIENT) private readonly redis: Redis) {}

  async publish(channel: string, message: unknown): Promise<void> {
    try {
      await this.redis.publish(channel, JSON.stringify(message))
    } catch (error: unknown) {
      this.logger.warn(`Realtime publish to ${channel} failed: ${String(error)}`)
    }
  }
}
