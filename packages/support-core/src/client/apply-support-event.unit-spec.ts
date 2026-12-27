import { describe, expect, it } from 'vitest'
import { applySupportEvent } from './apply-support-event.js'
import { type ChatMessage, DRAFT_ID, type SupportChatState } from './chat-state.js'

const user: ChatMessage = { id: 'u1', role: 'user', text: 'Hi', sources: [] }
const draft = (text: string): ChatMessage => ({
  id: DRAFT_ID,
  role: 'assistant',
  text,
  sources: [],
})
const streaming = (text: string): SupportChatState => ({
  status: 'streaming',
  messages: [user, draft(text)],
})

describe('applySupportEvent', () => {
  it('adds a citation without a url as a title-only source', () => {
    const state = applySupportEvent(streaming('Yes'), {
      type: 'citation',
      citation: { chunkId: 'a#0', title: 'Talk to a person' },
    })

    expect(state.messages[1]?.sources).toEqual([{ title: 'Talk to a person' }])
  })

  it('ignores a conversation state event', () => {
    const before = streaming('Yes')

    expect(applySupportEvent(before, { type: 'state', state: 'bot' })).toBe(before)
  })

  it('waits for an operator after a handoff and keeps the reply', () => {
    const state = applySupportEvent(streaming('Connecting you.'), {
      type: 'done',
      outcome: 'handed-off',
      grounded: false,
    })

    expect(state).toEqual({
      status: 'waiting_operator',
      messages: [user, { ...draft('Connecting you.'), id: 'reply-2' }],
    })
  })

  it('keeps earlier messages under their own ids when a reply settles', () => {
    const earlier: ChatMessage = { id: 'reply-0', role: 'assistant', text: 'Hello', sources: [] }
    const state = applySupportEvent(
      { status: 'streaming', messages: [earlier, user, draft('Sure.')] },
      { type: 'done', outcome: 'answered', grounded: true },
    )

    expect(state.status).toBe('idle')
    expect(state.messages.map((message) => message.id)).toEqual(['reply-0', 'u1', 'reply-3'])
  })

  it('drops the reply bubble and keeps the rest on an error', () => {
    expect(applySupportEvent(streaming('Half'), { type: 'error', code: 'model_failed' })).toEqual({
      status: 'error',
      messages: [user],
    })
  })
})
