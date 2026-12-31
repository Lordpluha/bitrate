import { describe, expect, it } from '@jest/globals'
import { findOtherLanguage } from './find-other-language'

const NAMES = ['Північне світло', 'Марта Лис']
const draft = (text: string) => ({ channel: 'INSTAGRAM' as const, text, hashtags: ['#новапісня'] })
const check = (...texts: string[]) => findOtherLanguage({ posts: texts.map(draft) }, NAMES)

describe('findOtherLanguage', () => {
  it('accepts an English draft that keeps names in their own alphabet', () => {
    expect(check('"Північне світло" is a quiet song. — Марта Лис')).toEqual([])
  })

  it('reports each draft written in another alphabet by its first words', () => {
    expect(
      check('Північне світло is out in March.', 'Північне світло — нова тиха пісня українською.'),
    ).toEqual([{ kind: 'language', value: 'нова тиха пісня' }])
  })

  it('allows two foreign words, not three', () => {
    expect(check('A song by Марти Лиса.')).toEqual([])
    expect(check('A song by Марти Лиса, слухайте.')).toHaveLength(1)
  })
})
