import { describe, expect, it } from 'vitest'
import { unquote } from './unquote.js'

describe('unquote', () => {
  it.each([
    ['"ab"', 'ab'],
    ["'ab'", 'ab'],
    ["  'a'  ", 'a'],
    ["''", ''],
  ])('removes the quotes of %j', (value, text) => {
    expect(unquote(value)).toBe(text)
  })

  it.each([
    ['"', '"'],
    ["'ab", "'ab"],
    ['"ab', '"ab'],
    ['ab', 'ab'],
    ['aba', 'aba'],
    ['"ab\'', '"ab\''],
    ['  x ', 'x'],
  ])('keeps %j unquoted', (value, text) => {
    expect(unquote(value)).toBe(text)
  })
})
