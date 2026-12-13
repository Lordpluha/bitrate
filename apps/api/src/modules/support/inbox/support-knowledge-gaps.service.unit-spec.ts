import type { PrismaService } from '@infra/prisma/prisma.service'
import { describe, expect, it, jest } from '@jest/globals'
import type { SupportKnowledgeGapRow } from './entities'
import { SupportKnowledgeGapsService } from './support-knowledge-gaps.service'

const NOW = new Date('2026-12-13T10:00:00Z')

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

function setup(rows: SupportKnowledgeGapRow[], questions: ({ text: string } | null)[]) {
  const prisma = {
    supportMessage: {
      findMany: jest
        .fn<(args: unknown) => Promise<SupportKnowledgeGapRow[]>>()
        .mockResolvedValue(rows),
      count: jest.fn<(args: unknown) => Promise<number>>().mockResolvedValue(rows.length),
      findFirst: jest.fn<(args: unknown) => Promise<{ text: string } | null>>(),
    },
  }
  for (const question of questions) prisma.supportMessage.findFirst.mockResolvedValueOnce(question)
  return { prisma, service: new SupportKnowledgeGapsService(prisma as unknown as PrismaService) }
}

describe('SupportKnowledgeGapsService', () => {
  it('lists unanswered replies with the question before each, filtered and newest first', async () => {
    const { prisma, service } = setup(
      [reply('1', 'UNGROUNDED', false), reply('2', 'HANDED_OFF', true)],
      [{ text: 'Where are the lyrics?' }, null],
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

  it('does not filter conversations without filters', async () => {
    const { prisma, service } = setup([], [])

    await service.list({})

    expect(prisma.supportMessage.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: expect.objectContaining({ conversation: {} }) }),
    )
  })
})
