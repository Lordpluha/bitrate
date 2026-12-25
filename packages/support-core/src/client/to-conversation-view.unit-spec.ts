import { describe, expect, it } from 'vitest'
import { toConversationView } from './to-conversation-view.js'

const SHAPE_ERROR = 'Unexpected support conversation response'

const conversation = (messages: unknown[]): Record<string, unknown> => ({
  id: 'c-1',
  state: 'operator',
  messages,
})

const message = (fields: Record<string, unknown>): Record<string, unknown> => ({
  id: 'm-1',
  role: 'assistant',
  text: 'Hello',
  ...fields,
})

describe('toConversationView: conversation shape', () => {
  it('keeps the id, the known state and the messages', () => {
    expect(toConversationView({ id: 'c-9', state: 'resolved', messages: [] })).toEqual({
      id: 'c-9',
      state: 'resolved',
      messages: [],
    })
  })

  it.each([
    ['null', null],
    ['a string', 'conversation'],
    ['a function with the right fields', Object.assign(() => undefined, conversation([]))],
    ['a numeric id', { id: 1, state: 'bot', messages: [] }],
    ['an unknown state', { id: 'c-1', state: 'closed', messages: [] }],
    ['a missing state', { id: 'c-1', messages: [] }],
    ['messages that are not a list', { id: 'c-1', state: 'bot', messages: 'none' }],
  ])('rejects %s', (_label, data) => {
    expect(() => toConversationView(data)).toThrow(SHAPE_ERROR)
  })
})

describe('toConversationView: messages', () => {
  it('keeps a well-formed message with its role and text', () => {
    const view = toConversationView(
      conversation([message({ id: 'm-2', role: 'operator', text: 'On it' })]),
    )

    expect(view.messages).toEqual([{ id: 'm-2', role: 'operator', text: 'On it', citations: [] }])
  })

  it('maps every known role to itself', () => {
    const roles = ['user', 'assistant', 'operator'].map((role) => message({ role }))

    expect(toConversationView(conversation(roles)).messages.map(({ role }) => role)).toEqual([
      'user',
      'assistant',
      'operator',
    ])
  })

  it.each([
    ['null', null],
    ['a string', 'hello'],
    ['a function with the right fields', Object.assign(() => undefined, message({}))],
    ['a numeric id', message({ id: 7 })],
    ['a missing text', message({ text: undefined })],
    ['an unknown role', message({ role: 'system' })],
  ])('drops a message that is %s and keeps the rest', (_label, entry) => {
    const view = toConversationView(conversation([entry, message({ id: 'm-ok' })]))

    expect(view.messages.map(({ id }) => id)).toEqual(['m-ok'])
  })
})

describe('toConversationView: citations', () => {
  it('defaults to no citations when the list is missing or not a list', () => {
    const view = toConversationView(
      conversation([message({ id: 'a' }), message({ id: 'b', citations: 'x' })]),
    )

    expect(view.messages.map(({ citations }) => citations)).toEqual([[], []])
  })

  it('keeps well-formed citations and drops the malformed ones', () => {
    const valid = { chunkId: 'k#0', title: 'Terms', url: 'https://x' }
    const citations = [
      null,
      'k#1',
      { title: 'No chunk' },
      { chunkId: 'k#2' },
      { chunkId: 3, title: 'Numeric chunk' },
      { chunkId: 'k#4', title: 4 },
      valid,
    ]

    const view = toConversationView(conversation([message({ citations })]))

    expect(view.messages[0]?.citations).toEqual([valid])
  })
})
