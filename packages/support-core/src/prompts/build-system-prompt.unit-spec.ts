import { describe, expect, it } from 'vitest'
import { buildSystemPrompt } from './build-system-prompt.js'

describe('buildSystemPrompt', () => {
  it('describes the audience on its own non-empty line', () => {
    const listener = buildSystemPrompt('listener', 'en', 'web').split('\n')
    const artist = buildSystemPrompt('artist', 'en', 'web').split('\n')

    expect(listener[1]).not.toBe('')
    expect(artist[1]).not.toBe('')
    expect(listener[1]).not.toBe(artist[1])
  })
})
