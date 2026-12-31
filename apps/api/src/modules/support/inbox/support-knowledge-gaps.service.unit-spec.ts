import type { PrismaService } from '@infra/prisma/prisma.service'
import { describe, expect, it, jest } from '@jest/globals'
import type { SupportKnowledgeGapRow } from './entities'
import { SupportKnowledgeGapsService } from './support-knowledge-gaps.service'

const NOW = new Date('2026-12-13T10:00:00Z')
const EARLIER = new Date('2026-12-13T09:59:00Z')

const reply = (id: string, outcome: 'UNGROUNDED' | 'HANDED_OFF', withTicket: boolean) =>
  ({
    id,
    createdAt: NOW,
    conversationId: `c-${id}`,
    role: 'ASSISTANT',
    text: `reply ${id}`,
    citations: null,
    outcome,
    conversation: {
      id: `c-${id}`,
      createdAt: NOW,
      updatedAt: NOW,
      audience: 'ARTIST',
      channel: 'TELEGRAM',
      locale: 'uk',
      state: 'BOT',
      guestTokenHash: null,
      userId: null,
      externalId: '42',
      inputTokens: 0,
      outputTokens: 0,
      lastMessageAt: NOW,
      ticket: withTicket ? { id: 't-1' } : null,
    },
  }) satisfies SupportKnowledgeGapRow

type FindFirstArgs = { where: { conversationId: string; role: string; createdAt: object } }
type FoundMessage = { text?: string; outcome?: string; createdAt?: Date } | null

/** `find` answers each `findFirst` lookup by its arguments, so lookup order does not matter. */
function setup(rows: SupportKnowledgeGapRow[], find: (args: FindFirstArgs) => FoundMessage) {
  const prisma = {
    supportMessage: {
      findMany: jest
        .fn<(args: unknown) => Promise<SupportKnowledgeGapRow[]>>()
        .mockResolvedValue(rows),
      count: jest.fn<(args: unknown) => Promise<number>>().mockResolvedValue(rows.length),
      findFirst: jest
        .fn<(args: FindFirstArgs) => Promise<FoundMessage>>()
        .mockImplementation(async (args) => find(args)),
    },
  }
  return { prisma, service: new SupportKnowledgeGapsService(prisma as unknown as PrismaService) }
}

describe('SupportKnowledgeGapsService', () => {
  it('lists unanswered replies with the question before each, filtered and newest first', async () => {
    const { prisma, service } = setup(
      [reply('1', 'UNGROUNDED', false), reply('2', 'HANDED_OFF', true)],
      ({ where }) =>
        where.conversationId === 'c-1' && where.role === 'USER'
          ? { text: 'Where are the lyrics?' }
          : null,
    )

    const page = await service.list({
      channel: 'telegram',
      audience: 'artist',
      locale: 'uk',
      limit: 2,
    })

    expect(prisma.supportMessage.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          role: 'ASSISTANT',
          outcome: { in: ['UNGROUNDED', 'HANDED_OFF'] },
          conversation: { channel: 'TELEGRAM', audience: 'ARTIST', locale: 'uk' },
        },
        include: { conversation: { include: { ticket: { select: { id: true } } } } },
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
        take: 2,
      }),
    )
    expect(prisma.supportMessage.count).toHaveBeenCalledWith({
      where: expect.objectContaining({ role: 'ASSISTANT' }),
    })
    expect(prisma.supportMessage.findFirst).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { conversationId: 'c-1', role: 'USER', createdAt: { lte: NOW } },
        orderBy: { createdAt: 'desc' },
        select: { text: true },
      }),
    )
    expect(page).toMatchObject({ total: 2, limit: 2 })
    expect(page.data).toEqual([
      expect.objectContaining({
        id: '1',
        question: 'Where are the lyrics?',
        reply: 'reply 1',
        outcome: 'ungrounded',
        channel: 'telegram',
        audience: 'artist',
        inInbox: false,
      }),
      expect.objectContaining({ id: '2', question: null, outcome: 'handed-off', inInbox: true }),
    ])
  })

  it('shows the question behind a reply without sources when the handoff accepts its offer', async () => {
    const { service } = setup([reply('1', 'HANDED_OFF', true)], ({ where }) => {
      if (where.role === 'ASSISTANT') return { outcome: 'UNGROUNDED', createdAt: EARLIER }
      return JSON.stringify(where.createdAt) === JSON.stringify({ lte: EARLIER })
        ? { text: 'Can I pay with crypto?' }
        : { text: 'yes' }
    })

    const page = await service.list({})

    expect(page.data[0]).toMatchObject({
      question: 'Can I pay with crypto?',
      outcome: 'handed-off',
    })
  })

  it('keeps the latest message when the handoff follows an answered reply', async () => {
    const { service } = setup([reply('1', 'HANDED_OFF', true)], ({ where }) =>
      where.role === 'ASSISTANT'
        ? { outcome: 'ANSWERED', createdAt: EARLIER }
        : {
            text:
              JSON.stringify(where.createdAt) === JSON.stringify({ lte: NOW })
                ? 'Call a person'
                : 'old',
          },
    )

    const page = await service.list({})

    expect(page.data[0]).toMatchObject({ question: 'Call a person' })
  })

  it('filters by outcome', async () => {
    const { prisma, service } = setup([], () => null)

    await service.list({ outcome: 'handed-off' })

    expect(prisma.supportMessage.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: expect.objectContaining({ outcome: 'HANDED_OFF' }) }),
    )
  })

  it('does not filter conversations without filters', async () => {
    const { prisma, service } = setup([], () => null)

    await service.list({})

    expect(prisma.supportMessage.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: expect.objectContaining({ conversation: {} }) }),
    )
  })
})
