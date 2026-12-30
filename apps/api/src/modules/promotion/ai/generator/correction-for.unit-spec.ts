import { describe, expect, it } from '@jest/globals'
import { correctionFor } from './correction-for'

describe('correctionFor', () => {
  it('adds nothing when no claim is known', () => {
    expect(correctionFor([])).toBe('')
  })

  it('asks to remove invented facts', () => {
    expect(
      correctionFor([
        { kind: 'year', value: '1987' },
        { kind: 'achievement', value: 'Grammy' },
      ]),
    ).toBe(
      '\n\nYour previous answer stated facts that are not in the context: "1987", "Grammy". Remove them and use only the context.',
    )
  })

  it('asks to put a dropped term back, not to remove it', () => {
    expect(correctionFor([{ kind: 'term', value: 'Bitrate' }])).toBe(
      '\n\nYour previous answer dropped or changed protected terms: "Bitrate". Include each one exactly as written.',
    )
  })

  it('asks to translate what stayed in English', () => {
    expect(correctionFor([{ kind: 'untranslated', value: 'It is out now.' }])).toBe(
      '\n\nYour previous answer left text in English: "It is out now.". Translate it.',
    )
  })

  it('asks for English when a draft was in another language', () => {
    expect(correctionFor([{ kind: 'language', value: 'нова тиха пісня' }])).toBe(
      '\n\nYour previous answer was not in English: "нова тиха пісня". Write every draft in English.',
    )
  })

  it('gives each kind its own paragraph', () => {
    const text = correctionFor([
      { kind: 'term', value: 'Bitrate' },
      { kind: 'year', value: '1987' },
    ])
    expect(text.split('\n\n')).toHaveLength(3)
  })
})
