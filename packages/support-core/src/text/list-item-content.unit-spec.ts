import { describe, expect, it } from 'vitest'
import { listItemContent } from './list-item-content.js'

describe('listItemContent', () => {
  it.each([
    ['- a', 'a'],
    ['* a', 'a'],
    ['+ a', 'a'],
    ['  -\ta', 'a'],
    ['-   a b  ', 'a b  '],
  ])('reads the content of %j', (line, content) => {
    expect(listItemContent(line)).toBe(content)
  })

  it.each(['x y', '-a', '-', '', '1. a'])('returns undefined for %j', (line) => {
    expect(listItemContent(line)).toBeUndefined()
  })
})
