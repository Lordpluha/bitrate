import { describe, expect, it } from 'vitest'
import { splitByWords } from './split-by-words.js'

const always = () => true
const never = () => false

describe('splitByWords', () => {
  it('returns no pieces for empty text', () => {
    expect(splitByWords('', always)).toEqual([])
  })

  it('collapses whitespace runs between words', () => {
    expect(splitByWords('a  \n b', always)).toEqual(['a b'])
  })

  it('gives each word its own piece when nothing fits', () => {
    expect(splitByWords('abc de', never)).toEqual(['abc', 'de'])
  })

  it('packs words while the candidate fits', () => {
    const fits = (candidate: string) => candidate.length <= 5
    expect(splitByWords('ab cd ef', fits)).toEqual(['ab cd', 'ef'])
  })
})
