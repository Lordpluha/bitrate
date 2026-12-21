import { describe, expect, it } from 'vitest'
import { isMessageKey } from './isMessageKey'

describe('isMessageKey', () => {
  it.each(['common.retry', 'common.states.errorTitle'])('accepts the message key %s', (key) => {
    expect(isMessageKey(key)).toBe(true)
  })

  it.each([
    ['a section, not a message', 'common.states'],
    ['an unknown key', 'common.nothing'],
    ['a key below a missing section', 'common.nothing.deeper'],
    ['a path into a message string', 'common.retry.0'],
    ['plain text', 'Try again'],
  ])('rejects %s', (_case, value) => {
    expect(isMessageKey(value)).toBe(false)
  })
})
