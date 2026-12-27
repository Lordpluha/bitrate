import { describe, expect, it } from '@jest/globals'
import { glossaryTerms } from './glossary-terms'

describe('glossaryTerms', () => {
  it('keeps plain http links and whole www links', () => {
    const source = 'Listen http://demo.example/a and www.demo.example/b today'
    expect(glossaryTerms(source, [])).toEqual(['http://demo.example/a', 'www.demo.example/b'])
  })

  it('ignores an empty name', () => {
    expect(glossaryTerms('Out now', [''])).toEqual([])
  })

  it('ignores a name made only of spaces even when the source has those spaces', () => {
    expect(glossaryTerms('Out  now', ['  '])).toEqual([])
  })

  it('returns nothing for a source without names, links or hashtags', () => {
    expect(glossaryTerms('New single soon', ['Afterglow'])).toEqual([])
  })
})
