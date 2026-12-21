import { describe, expect, it } from 'vitest'
import { DRAFT_ID, EMPTY_CHAT_STATE, type SupportChatState } from './chat-state.js'
import { startSupportTurn } from './start-support-turn.js'

describe('startSupportTurn', () => {
  it('adds the user message without sources and an empty reply bubble', () => {
    const state = startSupportTurn(EMPTY_CHAT_STATE, 'Hello')

    expect(state).toStrictEqual({
      status: 'sending',
      messages: [
        { id: 'user-0', role: 'user', text: 'Hello', sources: [] },
        { id: DRAFT_ID, role: 'assistant', text: '', sources: [] },
      ],
    })
  })

  it('adds no reply bubble while an operator is awaited', () => {
    const waiting: SupportChatState = {
      status: 'waiting_operator',
      messages: [{ id: 'm1', role: 'operator', text: 'Soon', sources: [] }],
    }

    const state = startSupportTurn(waiting, 'Any news?')

    expect(state).toStrictEqual({
      status: 'sending',
      messages: [
        { id: 'm1', role: 'operator', text: 'Soon', sources: [] },
        { id: 'user-1', role: 'user', text: 'Any news?', sources: [] },
      ],
    })
  })
})
