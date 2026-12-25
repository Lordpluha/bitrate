import { describe, expect, it } from '@jest/globals'
import { NotFoundException } from '@nestjs/common'
import { conversationRow, setupConversations } from './__tests__/support-conversations.fixtures'

describe('SupportConversationsService.forTurn', () => {
  it('returns the conversation in the support core vocabulary', async () => {
    const { service, prisma } = setupConversations(
      conversationRow({
        audience: 'ARTIST',
        channel: 'TELEGRAM',
        state: 'WAITING_OPERATOR',
        locale: 'pl',
        inputTokens: 120,
        outputTokens: 30,
      }),
    )

    const row = await service.forTurn('c1', { userId: 'u1' })

    expect(prisma.supportConversation.findUnique).toHaveBeenCalledWith({ where: { id: 'c1' } })
    expect(row).toStrictEqual({
      id: 'c1',
      audience: 'artist',
      locale: 'pl',
      channel: 'telegram',
      state: 'waiting_operator',
      inputTokens: 120,
      outputTokens: 30,
    })
  })

  it.each([
    ['uk', 'uk'],
    ['pl', 'pl'],
    ['en', 'en'],
    ['de', 'en'],
  ])('reads the stored locale %s as %s', async (stored, expected) => {
    const { service } = setupConversations(conversationRow({ locale: stored }))

    await expect(service.forTurn('c1', { userId: 'u1' })).resolves.toMatchObject({
      locale: expected,
    })
  })

  it('answers 404 for a missing conversation', async () => {
    const { service } = setupConversations(null)

    await expect(service.forTurn('c1', { userId: 'u1' })).rejects.toBeInstanceOf(NotFoundException)
  })

  it('answers 404 for someone else’s conversation', async () => {
    const { service } = setupConversations()

    await expect(service.forTurn('c1', { userId: 'u2' })).rejects.toBeInstanceOf(NotFoundException)
  })
})

describe('SupportConversationsService.forContact', () => {
  it('opens one anonymous listener conversation per messenger contact', async () => {
    const { service, prisma } = setupConversations(
      conversationRow({ channel: 'TELEGRAM', externalId: '42', userId: null, locale: 'uk' }),
    )

    const row = await service.forContact('telegram', '42', 'uk')

    expect(prisma.supportConversation.upsert).toHaveBeenCalledWith({
      where: { channel_externalId: { channel: 'TELEGRAM', externalId: '42' } },
      create: { audience: 'LISTENER', channel: 'TELEGRAM', externalId: '42', locale: 'uk' },
      update: {},
    })
    expect(row).toStrictEqual({
      id: 'c1',
      audience: 'listener',
      locale: 'uk',
      channel: 'telegram',
      state: 'bot',
      inputTokens: 0,
      outputTokens: 0,
    })
  })
})
