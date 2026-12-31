import { describe, expect, it } from 'vitest'
import { supportConversationDto } from './support.dto'
import { toSupportConversation, toSupportInboxItem, toSupportListFilters } from './support.mapper'
import { CONVERSATION_RESPONSE, ITEM_RESPONSE, MESSAGE_RESPONSE } from './support.mapper.fixture'

/** The conversation schema extends the item one, so an empty history parses a plain item. */
const parseItem = (item: object) =>
  supportConversationDto.parse({ ...item, messages: [], handoffQuestionIds: [] })

const EXPECTED_MESSAGE = {
  id: MESSAGE_RESPONSE.id,
  role: 'assistant',
  text: 'Try signing out and back in.',
  citations: [
    { title: 'Signing in', url: 'https://bitrate.me/help/sign-in' },
    { title: 'Sessions', url: null },
  ],
  createdAt: new Date(MESSAGE_RESPONSE.createdAt),
}

describe('toSupportInboxItem', () => {
  it('maps an open ticket with its last message into the domain', () => {
    expect(toSupportInboxItem(parseItem(ITEM_RESPONSE))).toEqual({
      id: ITEM_RESPONSE.id,
      audience: 'artist',
      channel: 'telegram',
      locale: 'uk',
      state: 'waiting_operator',
      userId: null,
      ticket: {
        reason: 'Cannot sign in',
        status: 'open',
        createdAt: new Date(ITEM_RESPONSE.ticket.createdAt),
        resolvedAt: null,
      },
      lastMessage: EXPECTED_MESSAGE,
      lastMessageAt: new Date(ITEM_RESPONSE.lastMessageAt),
      createdAt: new Date(ITEM_RESPONSE.createdAt),
    })
  })

  it('converts the resolution time and keeps a missing last message as null', () => {
    const item = toSupportInboxItem(
      parseItem({
        ...ITEM_RESPONSE,
        ticket: {
          ...ITEM_RESPONSE.ticket,
          status: 'resolved',
          resolvedAt: '2026-09-02T08:00:00.000Z',
        },
        lastMessage: null,
      }),
    )

    expect(item.ticket.status).toBe('resolved')
    expect(item.ticket.resolvedAt).toEqual(new Date('2026-09-02T08:00:00.000Z'))
    expect(item.lastMessage).toBeNull()
  })
})

describe('toSupportConversation', () => {
  it('keeps the inbox fields and maps the whole message history', () => {
    const conversation = toSupportConversation(supportConversationDto.parse(CONVERSATION_RESPONSE))

    expect(conversation).toMatchObject({ id: ITEM_RESPONSE.id, channel: 'telegram' })
    expect(conversation.messages).toEqual([EXPECTED_MESSAGE])
    expect(conversation.handoffQuestionIds).toEqual([MESSAGE_RESPONSE.id])
  })
})

describe('toSupportListFilters', () => {
  it('leaves every filter unset when none is chosen', () => {
    expect(toSupportListFilters({})).toEqual({
      status: undefined,
      channel: undefined,
      audience: undefined,
    })
  })

  it('carries each chosen filter onto the wire', () => {
    expect(
      toSupportListFilters({ status: 'resolved', channel: 'whatsapp', audience: 'listener' }),
    ).toEqual({ status: 'resolved', channel: 'whatsapp', audience: 'listener' })
  })
})
