import { type Citation, FIXED_TEXTS, type Locale } from '@bitrate/support-core'
import { Injectable, Logger, NotFoundException, UnauthorizedException } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import { SupportConversationsService } from '../chat/support-conversations.service.js'
import {
  MAX_SUPPORT_MESSAGE_CHARS,
  SUPPORT_TURN_LOCK_SECONDS,
  turnLeaseKey,
} from '../chat/support-limits.js'
import { SupportTurnService } from '../chat/support-turn.service.js'
import type { Env } from '../config/env.schema.js'
import { LeaseService } from '../lease/lease.service.js'
import { PrismaService } from '../prisma/prisma.service.js'
import { checkContactRate } from './check-contact-rate.js'
import { parseTelegramUpdate } from './parse-telegram-update.js'
import { telegramLocale } from './telegram-locale.js'
import type { TelegramSend, TelegramUpdate } from './telegram-messages.js'
import { TelegramPublisher } from './telegram-publisher.js'
import { isTelegramSecret } from './telegram-secret.js'

/** Thrown before a turn starts while another one holds the conversation; the queue retries. */
export class TelegramTurnBusyError extends Error {
  override name = 'TelegramTurnBusyError'
}

/**
 * The support assistant in Telegram (#574): the webhook verifies an update and hands it
 * to the broker, the consumer runs the same turn as the web chat and stores the answer for sending.
 */
@Injectable()
export class SupportTelegramService {
  private readonly logger = new Logger(SupportTelegramService.name)

  constructor(
    private readonly config: ConfigService<Env, true>,
    private readonly conversations: SupportConversationsService,
    private readonly turns: SupportTurnService,
    private readonly leases: LeaseService,
    private readonly prisma: PrismaService,
    private readonly publisher: TelegramPublisher,
  ) {}

  /** Off (404) until both the token and the secret are set; a wrong secret is 401. */
  async accept(secret: string | undefined, body: unknown): Promise<void> {
    const expected = this.config.get('TELEGRAM_WEBHOOK_SECRET', { infer: true })
    const token = this.config.get('TELEGRAM_BOT_TOKEN', { infer: true })
    if (!(expected && token)) throw new NotFoundException()
    if (!isTelegramSecret(expected, secret)) throw new UnauthorizedException()
    const update = parseTelegramUpdate(body)
    if (!update) return
    // Fails unless the broker took it, and Telegram then delivers the update again.
    await this.publisher.update(update)
  }

  /** One incoming message. Throws only before the turn starts, so a retry never repeats it. */
  async handleUpdate(update: TelegramUpdate): Promise<void> {
    const locale = telegramLocale(update.languageCode)
    if (await this.isHandled(update.updateId)) return
    if (/^\/start(\s|$)/.test(update.text)) {
      return await this.reply(update.chatId, FIXED_TEXTS[locale].welcome, [], locale)
    }
    const rate = await checkContactRate(this.prisma, 'telegram', update.chatId)
    if (rate === 'notify')
      return await this.reply(update.chatId, FIXED_TEXTS[locale].limited, [], locale)
    if (rate === 'drop') return

    const conversation = await this.conversations.forContact('telegram', update.chatId, locale)
    const release = await this.leases.acquire(
      turnLeaseKey(conversation.id),
      SUPPORT_TURN_LOCK_SECONDS,
    )
    if (!release) throw new TelegramTurnBusyError()
    try {
      if (!(await this.claim(update.updateId))) return
      let answer = ''
      const citations: Citation[] = []
      for await (const event of this.turns.run(
        conversation,
        update.text.slice(0, MAX_SUPPORT_MESSAGE_CHARS),
      )) {
        if (event.type === 'text-delta') answer += event.text
        if (event.type === 'citation') citations.push(event.citation)
      }
      // While an operator holds the conversation the turn only stores the message.
      if (answer.trim()) await this.reply(update.chatId, answer, citations, conversation.locale)
    } catch (error: unknown) {
      // Never log the message text; the turn already handed off what it could.
      this.logger.error(`Telegram turn ${conversation.id} failed: ${String(error)}`)
    } finally {
      await release()
    }
  }

  private async isHandled(updateId: number) {
    return (await this.prisma.handledTelegramUpdate.count({ where: { updateId } })) > 0
  }

  /** False when another delivery of the update has already started its turn. */
  private async claim(updateId: number) {
    const { count } = await this.prisma.handledTelegramUpdate.createMany({
      data: { updateId },
      skipDuplicates: true,
    })
    return count > 0
  }

  private async reply(chatId: string, text: string, citations: Citation[], locale: Locale) {
    const payload: TelegramSend = {
      chatId,
      text,
      // Copied field by field: the column takes plain JSON.
      citations: citations.map(({ chunkId, title, url }) => ({
        chunkId,
        title,
        ...(url === undefined ? {} : { url }),
      })),
      locale,
    }
    await this.prisma.telegramOutbox.create({ data: { payload } })
  }
}
