import type { ConversationState } from '@bitrate/support-core'
import { describe, expect, it } from 'vitest'
import { STATE_FROM_DB, STATE_TO_DB } from './support-enum-maps.js'

describe('support enum maps', () => {
  it.each<ConversationState>(['bot', 'waiting_operator', 'operator', 'resolved'])(
    'stores the conversation state %s and reads it back unchanged',
    (state) => {
      expect(STATE_FROM_DB[STATE_TO_DB[state]]).toBe(state)
    },
  )
})
