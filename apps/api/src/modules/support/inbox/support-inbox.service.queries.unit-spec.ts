import type { PrismaService } from '@infra/prisma/prisma.service'
import type { TelegramSendJob } from '@infra/queues/support-telegram.queue'
import { beforeEach, describe, expect, it, jest } from '@jest/globals'
import type { SupportTicket } from '@prisma/client'
import type { Queue } from 'bullmq'
import type { SupportInboxRow } from './entities'
import { SupportInboxService } from './support-inbox.service'

const NOW = new Date('2026-11-24T10:00:00Z')

const ticket: SupportTicket = {
  id: 't-1',
  createdAt: NOW,
  updatedAt: NOW,
  conversationId: 'c-1',
  reason: 'Payout is late',
  status: 'OPEN',
  resolvedAt: null,
}

const row = (id: string, rowTicket: SupportTicket | null): SupportInboxRow => ({
  id,
  createdAt: NOW,
  updatedAt: NOW,
  audience: 'ARTIST',
  channel: 'WEB',
  locale: 'uk',
  state: 'WAITING_OPERATOR',
  guestTokenHash: 'hash',
  userId: null,
  externalId: null,
  inputTokens: 0,
  outputTokens: 0,
  lastMessageAt: NOW,
  ticket: rowTicket,
  messages: [],
})

type TicketLookup = {
  id: string
  conversation: { channel: 'WEB' | 'TELEGRAM'; externalId: string | null; locale: string }
}

function makePrisma() {
  return {
    supportConversation: {
      findMany: jest.fn<(args?: unknown) => Promise<SupportInboxRow[]>>(),
      count: jest.fn<(args?: unknown) => Promise<number>>(),
      findUnique: jest.fn<(args?: unknown) => Promise<SupportInboxRow | null>>(),
      update: jest.fn<(args?: unknown) => Promise<unknown>>().mockResolvedValue({}),
    },
    supportTicket: {
      findUnique: jest.fn<(args?: unknown) => Promise<TicketLookup | null>>(),
      update: jest.fn<(args?: unknown) => Promise<unknown>>().mockResolvedValue({}),
    },
    supportMessage: {
      create: jest.fn<(args?: unknown) => Promise<unknown>>().mockResolvedValue({}),
    },
    $transaction: jest.fn(async (operations: Promise<unknown>[]) => await Promise.all(operations)),
  }
}

describe('SupportInboxService queries', () => {
  let prisma: ReturnType<typeof makePrisma>
  let service: SupportInboxService
  let telegram: { add: jest.Mock<(...args: unknown[]) => Promise<unknown>> }

  beforeEach(() => {
    prisma = makePrisma()
    telegram = { add: jest.fn(async () => ({})) }
    service = new SupportInboxService(
      prisma as unknown as PrismaService,
      telegram as unknown as Queue<TelegramSendJob>,
    )
  })

  describe('list', () => {
    it('loads each ticket with only the newest message and counts with the same filter', async () => {
      prisma.supportConversation.findMany.mockResolvedValue([])
      prisma.supportConversation.count.mockResolvedValue(0)

      await service.list({ channel: 'telegram' })

      const where = { ticket: { isNot: null }, channel: 'TELEGRAM' }
      expect(prisma.supportConversation.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where,
          include: { ticket: true, messages: { orderBy: { createdAt: 'desc' }, take: 1 } },
        }),
      )
      expect(prisma.supportConversation.count).toHaveBeenCalledWith({ where })
    })

    it('drops rows whose ticket is missing', async () => {
      prisma.supportConversation.findMany.mockResolvedValue([row('c-1', ticket), row('c-2', null)])
      prisma.supportConversation.count.mockResolvedValue(2)

      const page = await service.list({})

      expect(page.data.map((item) => item.id)).toEqual(['c-1'])
    })
  })

  describe('view', () => {
    it('loads the conversation by id with its ticket and the history oldest first', async () => {
      prisma.supportConversation.findUnique.mockResolvedValue(row('c-1', ticket))

      await service.view('c-1')

      expect(prisma.supportConversation.findUnique).toHaveBeenCalledWith({
        where: { id: 'c-1' },
        include: { ticket: true, messages: { orderBy: { createdAt: 'asc' } } },
      })
    })
  })

  describe('reply', () => {
    beforeEach(() => {
      prisma.supportConversation.findUnique.mockResolvedValue(row('c-1', ticket))
    })

    it('looks the ticket up by conversation with the channel it runs in', async () => {
      prisma.supportTicket.findUnique.mockResolvedValue({
        id: 't-1',
        conversation: { channel: 'WEB', externalId: null, locale: 'uk' },
      })

      await service.reply('c-1', 'Hello')

      expect(prisma.supportTicket.findUnique).toHaveBeenCalledWith({
        where: { conversationId: 'c-1' },
        select: {
          id: true,
          conversation: { select: { channel: true, externalId: true, locale: true } },
        },
      })
    })

    it('does not queue a web reply even when the conversation has an external id', async () => {
      prisma.supportTicket.findUnique.mockResolvedValue({
        id: 't-1',
        conversation: { channel: 'WEB', externalId: '42', locale: 'uk' },
      })

      await service.reply('c-1', 'Hello')

      expect(telegram.add).not.toHaveBeenCalled()
    })

    it('does not queue a Telegram reply without a chat to send it to', async () => {
      prisma.supportTicket.findUnique.mockResolvedValue({
        id: 't-1',
        conversation: { channel: 'TELEGRAM', externalId: null, locale: 'uk' },
      })

      await service.reply('c-1', 'Hello')

      expect(telegram.add).not.toHaveBeenCalled()
    })

    it('falls back to English for a Telegram conversation in an unknown locale', async () => {
      prisma.supportTicket.findUnique.mockResolvedValue({
        id: 't-1',
        conversation: { channel: 'TELEGRAM', externalId: '42', locale: 'xx' },
      })

      await service.reply('c-1', 'Hello')

      expect(telegram.add).toHaveBeenCalledWith(
        'send',
        { chatId: '42', text: 'Hello', citations: [], locale: 'en' },
        expect.anything(),
      )
    })
  })
})
