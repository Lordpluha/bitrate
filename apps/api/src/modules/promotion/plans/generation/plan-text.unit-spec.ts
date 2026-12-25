import { describe, expect, it } from '@jest/globals'
import { planText } from './plan-text'

describe('planText', () => {
  it('joins every step title and body into one text', () => {
    const step = { offsetDays: 0, kind: 'ACTION' as const, channels: [] }
    const text = planText({
      steps: [
        { ...step, title: 'Share a hook', body: 'Post 15 seconds.' },
        { ...step, title: 'Thank fans', body: 'Reply to comments.' },
      ],
    })
    expect(text).toBe('Share a hook\nPost 15 seconds.\nThank fans\nReply to comments.')
  })
})
