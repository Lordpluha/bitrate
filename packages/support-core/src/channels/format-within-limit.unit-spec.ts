import { describe, expect, it } from 'vitest'
import { formatWithinLimit } from './format-within-limit.js'

const identity = (text: string) => text
const bold = (text: string) => `*${text}*`

describe('formatWithinLimit', () => {
  it('keeps a paragraph that fits exactly as formatted, whitespace included', () => {
    expect(formatWithinLimit('a  b', identity, 4)).toEqual(['a  b'])
  })

  it('splits a long paragraph into the longest word runs that fit once formatted', () => {
    expect(formatWithinLimit('one two three', identity, 7)).toEqual(['one two', 'three'])
  })

  it('measures the formatted text, not the source', () => {
    expect(formatWithinLimit('one two three', bold, 9)).toEqual(['*one two*', '*three*'])
  })

  it('truncates a single word that does not fit on its own', () => {
    expect(formatWithinLimit('abcdefghij', identity, 4)).toEqual(['abcd'])
  })
})
