import type { SupportEvent } from '@bitrate/support-core'
import type { ConfigService } from '@nestjs/config'
import { vi } from 'vitest'
import type { SupportConversationRow } from '../../chat/support-conversation-row.js'
import type { SupportConversationsService } from '../../chat/support-conversations.service.js'
import type { SupportTurnService } from '../../chat/support-turn.service.js'
import type { Env } from '../../config/env.schema.js'
import type { LeaseService, ReleaseLease } from '../../lease/lease.service.js'
import type { PrismaService } from '../../prisma/prisma.service.js'
import { SupportTelegramService } from '../support-telegram.service.js'
import type { TelegramUpdate } from '../telegram-messages.js'
import type { TelegramPublisher } from '../telegram-publisher.js'

export const TELEGRAM_SECRET = 'telegram-secret-123'

export const update = (text: string): TelegramUpdate => ({
  updateId: 7,
  chatId: '42',
  text,
  languageCode: 'uk',
})

export const conversation: SupportConversationRow = {
  id: 'c-1',
  audience: 'listener',
  locale: 'uk',
  channel: 'telegram',
  state: 'bot',
  inputTokens: 0,
  outputTokens: 0,
}

export async function* events(list: SupportEvent[]): AsyncGenerator<SupportEvent> {
  yield* list
}

/** The service over in-memory collaborators. `counter` holds the contact's messages this minute. */
export function setup(
  env: Record<string, string | undefined> = {
    TELEGRAM_BOT_TOKEN: 'token-1234567890abcdefgh',
    TELEGRAM_WEBHOOK_SECRET: TELEGRAM_SECRET,
  },
) {
  const counter = { value: 0 }
  const handled = new Set<number>()
  const outbox: unknown[] = []
  const release = vi.fn<ReleaseLease>(async () => undefined)
  const leases = {
    acquire: vi.fn<LeaseService['acquire']>(async () => release),
  }
  const prisma = {
    contactRate: { upsert: async () => ({ count: ++counter.value }) },
    handledTelegramUpdate: {
      count: async ({ where }: { where: { updateId: number } }) =>
        handled.has(where.updateId) ? 1 : 0,
      createMany: ({ data }: { data: { updateId: number } }) => {
        if (handled.has(data.updateId)) return Promise.resolve({ count: 0 })
        handled.add(data.updateId)
        return Promise.resolve({ count: 1 })
      },
    },
    telegramOutbox: {
      create: async ({ data }: { data: { payload: unknown } }) => outbox.push(data.payload),
    },
  }
  const publisher = { update: vi.fn<TelegramPublisher['update']>(async () => undefined) }
  const conversations = { forContact: vi.fn(async (..._args: unknown[]) => conversation) }
  const turns = { run: vi.fn((..._args: unknown[]) => events([])) }
  const service = new SupportTelegramService(
    { get: (key: string) => env[key] } as unknown as ConfigService<Env, true>,
    conversations as unknown as SupportConversationsService,
    turns as unknown as SupportTurnService,
    leases as unknown as LeaseService,
    prisma as unknown as PrismaService,
    publisher as unknown as TelegramPublisher,
  )
  return {
    service,
    publisher,
    leases,
    release,
    conversations,
    turns,
    counter,
    handled,
    sent: () => outbox,
  }
}
