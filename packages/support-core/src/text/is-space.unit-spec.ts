import { describe, expect, it } from 'vitest'
import { isSpace } from './is-space.js'

describe('isSpace', () => {
  it.each([' ', '\t'])('accepts %j', (char) => {
    expect(isSpace(char)).toBe(true)
  })

  it.each(['x', '\n', '', undefined])('rejects %j', (char) => {
    expect(isSpace(char)).toBe(false)
  })
})
