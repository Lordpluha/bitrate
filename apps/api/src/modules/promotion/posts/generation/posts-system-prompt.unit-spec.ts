import { describe, expect, it } from '@jest/globals'
import { POSTS_SYSTEM_PROMPT } from './posts-system-prompt'

describe('POSTS_SYSTEM_PROMPT', () => {
  it('gives the model its rules, one per line', () => {
    expect(POSTS_SYSTEM_PROMPT.trim()).not.toBe('')
    expect(POSTS_SYSTEM_PROMPT.split('\n').length).toBeGreaterThan(1)
  })
})
