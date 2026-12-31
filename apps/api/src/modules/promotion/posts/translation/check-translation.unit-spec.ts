import { describe, expect, it } from '@jest/globals'
import { checkTranslation } from './check-translation'

const SOURCE = [
  'Північне світло by Марта Лис is out Mar 19, 2027.',
  'I finished it late at night. Hear it on Bitrate.',
  '#newmusic',
].join('\n')
const TERMS = ['Північне світло', 'Марта Лис', 'Bitrate', '#newmusic']

describe('checkTranslation', () => {
  it('reports the sentences of a text returned in English', () => {
    expect(checkTranslation(SOURCE, SOURCE, TERMS)).toEqual([
      { kind: 'untranslated', value: 'Північне світло by Марта Лис is out Mar 19, 2027.' },
      { kind: 'untranslated', value: 'I finished it late at night.' },
    ])
  })

  it('reports one English sentence in an otherwise translated text', () => {
    const translation =
      'Північне світло – Марта Лис, premiera 19 marca 2027.\nI finished it late at night. Posłuchaj na Bitrate.\n#newmusic'
    expect(checkTranslation(SOURCE, translation, TERMS)).toEqual([
      { kind: 'untranslated', value: 'I finished it late at night.' },
    ])
  })

  it('accepts a translation that keeps names and hashtags', () => {
    const translation =
      'Північне світло – Марта Лис, premiera 19 marca 2027.\nNagranie powstało późno w nocy. Posłuchaj na Bitrate.\n#newmusic'
    expect(checkTranslation(SOURCE, translation, TERMS)).toEqual([])
  })

  it('does not count the words of a long kept name', () => {
    const title = 'The Last Train Out of Here'
    expect(checkTranslation(`${title}.`, `${title}.`, [title])).toEqual([])
  })

  it('counts words from four: three may stay, four may not', () => {
    expect(checkTranslation('Out right now.', 'Out right now.', [])).toEqual([])
    expect(checkTranslation('It is out now.', 'It is out now.', [])).toEqual([
      { kind: 'untranslated', value: 'It is out now.' },
    ])
  })

  it('still reports a dropped term', () => {
    expect(checkTranslation('Hear it on Bitrate.', 'Posłuchaj.', ['Bitrate'])).toEqual([
      { kind: 'term', value: 'Bitrate' },
    ])
  })
})
