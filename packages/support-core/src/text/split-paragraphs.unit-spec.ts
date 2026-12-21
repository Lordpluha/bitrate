import { describe, expect, it } from 'vitest'
import { splitParagraphs } from './split-paragraphs.js'

describe('splitParagraphs', () => {
  it('splits at whitespace-only lines', () => {
    expect(splitParagraphs('a\n \t\nb')).toEqual(['a', 'b'])
  })

  it('trims each paragraph and keeps its inner lines', () => {
    expect(splitParagraphs('  a\nb  \n\n\n c ')).toEqual(['a\nb', 'c'])
  })
})
