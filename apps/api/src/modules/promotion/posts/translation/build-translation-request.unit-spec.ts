import { describe, expect, it } from '@jest/globals'
import { buildTranslationRequest, TRANSLATION_SYSTEM_PROMPT } from './build-translation-request'

describe('TRANSLATION_SYSTEM_PROMPT', () => {
  it('gives the model one instruction per line', () => {
    const lines = TRANSLATION_SYSTEM_PROMPT.split('\n')
    expect(lines).toHaveLength(4)
    expect(lines.every((line) => line.trim().length > 0)).toBe(true)
  })
})

describe('buildTranslationRequest', () => {
  it('leaves out the protected terms line when there are no terms', () => {
    const { prompt, facts } = buildTranslationRequest('Out now.', 'uk', [])
    expect(prompt).toBe('Translate into Ukrainian.\nSource:\nOut now.')
    expect(facts).toEqual(['Out now.'])
  })

  it('quotes every protected term on its own line before the source', () => {
    const { prompt } = buildTranslationRequest('Afterglow on Bitrate.', 'pl', [
      'Afterglow',
      'Bitrate',
    ])
    expect(prompt).toBe(
      'Translate into Polish.\nProtected terms: "Afterglow", "Bitrate".\nSource:\nAfterglow on Bitrate.',
    )
  })
})
