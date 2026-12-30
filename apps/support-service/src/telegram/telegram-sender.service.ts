import { type Citation, renderForChannel } from '@bitrate/support-core'
import { Injectable, Logger } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import type { Env } from '../config/env.schema.js'
import { sendTelegramMessage, TelegramApiError } from './telegram-bot-api.js'
import type { TelegramSend } from './telegram-messages.js'

/** Renders a message for Telegram (HTML, sources, 4000-character parts) and sends it. */
@Injectable()
export class TelegramSender {
  private readonly logger = new Logger(TelegramSender.name)

  constructor(private readonly config: ConfigService<Env, true>) {}

  /** Throws when a retry can help; a message Telegram refuses for good is logged and dropped. */
  async send({ chatId, text, citations, locale }: TelegramSend): Promise<void> {
    const token = this.config.get('TELEGRAM_BOT_TOKEN', { infer: true })
    if (!token) {
      this.logger.error('Dropped a Telegram message: TELEGRAM_BOT_TOKEN is not set')
      return
    }
    const message = { text, citations: citations.map(toCitation) }
    for (const part of renderForChannel(message, 'telegram', locale)) {
      try {
        await sendTelegramMessage(token, chatId, part)
      } catch (error: unknown) {
        if (!(error instanceof TelegramApiError && error.permanent)) throw error
        this.logger.warn(`Dropped a Telegram message: ${error.message}`)
        return
      }
    }
  }
}

function toCitation({ chunkId, title, url }: TelegramSend['citations'][number]): Citation {
  return { chunkId, title, ...(url === undefined ? {} : { url }) }
}
