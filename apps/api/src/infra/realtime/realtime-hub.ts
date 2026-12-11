import { REDIS_CLIENT } from '@infra/cache/cache.constants'
import { Inject, Injectable, Logger, type OnApplicationShutdown } from '@nestjs/common'
import type { Redis } from 'ioredis'

/** Receives one parsed message published on a channel. */
export type RealtimeListener = (message: unknown) => void

/** Stops a listener; the channel is unsubscribed once nobody listens to it. */
export type RealtimeUnsubscribe = () => Promise<void>

/**
 * Fans Redis pub/sub messages out to the streams open in this process. One subscriber
 * connection serves every stream, created on first use so processes that only publish
 * (admin-api) never open it. ioredis re-subscribes on its own after a reconnect.
 */
@Injectable()
export class RealtimeHub implements OnApplicationShutdown {
  private readonly logger = new Logger(RealtimeHub.name)
  private readonly listeners = new Map<string, Set<RealtimeListener>>()
  private subscriber?: Redis

  constructor(@Inject(REDIS_CLIENT) private readonly redis: Redis) {}

  async subscribe(channel: string, listener: RealtimeListener): Promise<RealtimeUnsubscribe> {
    const existing = this.listeners.get(channel)
    const listeners = existing ?? new Set<RealtimeListener>()
    listeners.add(listener)
    this.listeners.set(channel, listeners)
    if (!existing) {
      try {
        await this.connection().subscribe(channel)
      } catch (error: unknown) {
        this.listeners.delete(channel)
        throw error
      }
    }
    return () => this.remove(channel, listeners, listener)
  }

  async onApplicationShutdown() {
    const subscriber = this.subscriber
    if (!subscriber || subscriber.status === 'end') return
    await subscriber.quit().catch(() => subscriber.disconnect())
  }

  private async remove(
    channel: string,
    listeners: Set<RealtimeListener>,
    listener: RealtimeListener,
  ): Promise<void> {
    listeners.delete(listener)
    // A newer set means the channel was dropped and subscribed again meanwhile: leave it be.
    if (listeners.size > 0 || this.listeners.get(channel) !== listeners) return
    this.listeners.delete(channel)
    await this.subscriber?.unsubscribe(channel).catch((error: unknown) => {
      this.logger.warn(`Realtime unsubscribe from ${channel} failed: ${String(error)}`)
    })
  }

  private connection(): Redis {
    if (this.subscriber) return this.subscriber
    const subscriber = this.redis.duplicate()
    subscriber.on('message', (channel: string, raw: string) => this.dispatch(channel, raw))
    subscriber.on('error', (error: Error) => {
      this.logger.warn(`Realtime subscriber error: ${error.message}`)
    })
    this.subscriber = subscriber
    return subscriber
  }

  private dispatch(channel: string, raw: string) {
    const listeners = this.listeners.get(channel)
    if (!listeners) return
    let message: unknown
    try {
      message = JSON.parse(raw)
    } catch {
      this.logger.warn(`Dropping a malformed realtime message on ${channel}`)
      return
    }
    for (const listener of listeners) listener(message)
  }
}
