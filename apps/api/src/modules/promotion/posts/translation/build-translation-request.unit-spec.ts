import { describe, expect, it } from '@jest/globals'
import { buildTranslationRequest, TRANSLATION_SYSTEM_PROMPT } from './build-translation-request'
import { voiceFormRule } from './voice-form-rule'

describe('TRANSLATION_SYSTEM_PROMPT', () => {
  it('gives the model one instruction per line', () => {
    const lines = TRANSLATION_SYSTEM_PROMPT.split('\n')
    expect(lines).toHaveLength(5)
    expect(lines.every((line) => line.trim().length > 0)).toBe(true)
  })
})

describe('buildTranslationRequest', () => {
  it('leaves out the protected terms line when there are no terms', () => {
    const { prompt, facts } = buildTranslationRequest('Out now.', 'uk', [], 'NEUTRAL')
    expect(prompt).toBe(
      `Translate into Ukrainian.\n${voiceFormRule('NEUTRAL', 'uk')}\nSource:\nOut now.`,
    )
    expect(facts).toEqual(['Out now.'])
  })

  it('quotes every protected term on its own line before the source', () => {
    const { prompt } = buildTranslationRequest(
      'Afterglow on Bitrate.',
      'pl',
      ['Afterglow', 'Bitrate'],
      'FEMININE',
    )
    expect(prompt).toBe(
      `Translate into Polish.\n${voiceFormRule('FEMININE', 'pl')}\nProtected terms: "Afterglow", "Bitrate".\nSource:\nAfterglow on Bitrate.`,
    )
  })
})
