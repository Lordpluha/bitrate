import { Inject, Injectable, type OnApplicationShutdown } from '@nestjs/common'
import type { ClientProxy } from '@nestjs/microservices'
import { lastValueFrom, timeout } from 'rxjs'
import { TELEGRAM_MESSAGES, type TelegramSend, type TelegramUpdate } from './telegram-messages.js'

/** Injection token of the RabbitMQ connection. */
export const SUPPORT_BROKER = Symbol('SUPPORT_BROKER')

/** How long a caller waits for the broker before the call fails. */
const PUBLISH_TIMEOUT_MS = 5_000

/** Publishes Telegram messages. Both methods reject unless the broker confirmed the message. */
@Injectable()
export class TelegramPublisher implements OnApplicationShutdown {
  constructor(@Inject(SUPPORT_BROKER) private readonly broker: ClientProxy) {}

  async update(message: TelegramUpdate) {
    await this.publish(TELEGRAM_MESSAGES.UPDATE, message)
  }

  async send(message: TelegramSend) {
    await this.publish(TELEGRAM_MESSAGES.SEND, message)
  }

  async onApplicationShutdown() {
    await this.broker.close()
  }

  private async publish(name: string, message: object) {
    try {
      await lastValueFrom(this.broker.emit(name, message).pipe(timeout(PUBLISH_TIMEOUT_MS)), {
        defaultValue: undefined,
      })
    } catch (cause) {
      // Nest rejects with a plain object or a string when the broker is unreachable
      throw new Error(`Could not publish ${name}`, { cause })
    }
  }
}
