import { describe, expect, it } from 'vitest'
import { chatStateFromView } from './chat-state-from-view.js'

describe('chatStateFromView', () => {
  it('turns citations into sources, keeping a url only when there is one', () => {
    const state = chatStateFromView({
      id: 'c1',
      state: 'bot',
      messages: [
        {
          id: 'm1',
          role: 'assistant',
          text: 'See the docs',
          citations: [
            { chunkId: 'a#0', title: 'Terms', url: 'https://x' },
            { chunkId: 'b#1', title: 'Privacy' },
          ],
        },
      ],
    })

    expect(state).toStrictEqual({
      status: 'idle',
      messages: [
        {
          id: 'm1',
          role: 'assistant',
          text: 'See the docs',
          sources: [{ title: 'Terms', url: 'https://x' }, { title: 'Privacy' }],
        },
      ],
    })
  })

  it('waits for an operator while one is answering', () => {
    expect(chatStateFromView({ id: 'c1', state: 'operator', messages: [] }).status).toBe(
      'waiting_operator',
    )
  })
})
