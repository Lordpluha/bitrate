import { NotFoundException } from '@nestjs/common'
import { describe, expect, it } from 'vitest'
import {
  CREATED_AT,
  conversationRow,
  setupConversations,
} from './__tests__/support-conversations.fixtures.js'
import { canAccessConversation } from './can-access-conversation.js'
import { hashGuestToken } from './guest-token.js'

const ordered = { messages: { orderBy: { createdAt: 'asc' } } }

describe('SupportConversationsService.create', () => {
  it('ties a listener conversation to the user and returns no token', async () => {
    const { service, prisma } = setupConversations()

    const result = await service.create({ audience: 'artist', locale: 'uk', userId: 'u1' })

    expect(prisma.supportConversation.create).toHaveBeenCalledWith({
      data: { audience: 'ARTIST', locale: 'uk', userId: 'u1' },
      include: ordered,
    })
    expect(result).not.toHaveProperty('token')
    expect(result.conversation).toMatchObject({
      id: 'c1',
      audience: 'listener',
      state: 'bot',
      messages: [],
      createdAt: CREATED_AT,
    })
  })

  it('gives a guest a token whose hash is stored and which opens the conversation', async () => {
    const { service, prisma } = setupConversations()

    const result = await service.create({ audience: 'listener', locale: 'en' })

    expect(result.token).toEqual(expect.any(String))
    const token = result.token ?? ''
    expect(prisma.supportConversation.create).toHaveBeenCalledWith({
      data: { audience: 'LISTENER', locale: 'en', guestTokenHash: hashGuestToken(token) },
      include: ordered,
    })
    const stored = conversationRow({ userId: null, guestTokenHash: hashGuestToken(token) })
    expect(canAccessConversation(stored, { token })).toBe(true)
  })

  it('issues a different token for each guest conversation', async () => {
    const { service } = setupConversations()

    const first = await service.create({ audience: 'listener', locale: 'en' })
    const second = await service.create({ audience: 'listener', locale: 'en' })

    expect(first.token).not.toBe(second.token)
  })
})

describe('SupportConversationsService.view', () => {
  it('returns the conversation with its messages to its owner', async () => {
    const { service, prisma } = setupConversations(conversationRow({ state: 'OPERATOR' }))

    const entity = await service.view('c1', { userId: 'u1' })

    expect(prisma.supportConversation.findUnique).toHaveBeenCalledWith({
      where: { id: 'c1' },
      include: ordered,
    })
    expect(entity).toMatchObject({ id: 'c1', state: 'operator', messages: [] })
  })

  it('answers 404 for a missing conversation', async () => {
    const { service } = setupConversations(null)

    await expect(service.view('c1', { userId: 'u1' })).rejects.toBeInstanceOf(NotFoundException)
  })

  it('answers 404 for someone else’s conversation', async () => {
    const { service } = setupConversations()

    await expect(service.view('c1', { userId: 'u2' })).rejects.toBeInstanceOf(NotFoundException)
  })

  it('answers 404 to a guest without the right token', async () => {
    const { service } = setupConversations(
      conversationRow({ userId: null, guestTokenHash: hashGuestToken('right') }),
    )

    await expect(service.view('c1', { token: 'wrong' })).rejects.toBeInstanceOf(NotFoundException)
    await expect(service.view('c1', { token: 'right' })).resolves.toMatchObject({ id: 'c1' })
  })
})
