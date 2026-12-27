import { describe, expect, it } from 'vitest'
import { EMPTY_CHAT_STATE } from './chat-state.js'
import { failSupportTurn } from './fail-support-turn.js'
import { startSupportTurn } from './start-support-turn.js'

describe('failSupportTurn', () => {
  it('treats a missing response as the service being down when online is not given', () => {
    const state = failSupportTurn(startSupportTurn(EMPTY_CHAT_STATE, 'Hi'), undefined)

    expect(state.status).toBe('unavailable')
  })
})
