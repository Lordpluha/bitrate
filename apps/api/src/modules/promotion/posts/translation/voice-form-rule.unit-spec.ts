import { describe, expect, it } from '@jest/globals'
import { voiceFormRule } from './voice-form-rule'

describe('voiceFormRule', () => {
  it.each([
    ['FEMININE', 'uk', 'я закінчила'],
    ['MASCULINE', 'uk', 'я закінчив'],
    ['FEMININE', 'pl', 'skończyłam'],
    ['MASCULINE', 'pl', 'skończyłem'],
  ] as const)('names the %s form in %s with an example', (form, language, example) => {
    const rule = voiceFormRule(form, language)
    expect(rule).toContain(`the ${form.toLowerCase()} form`)
    expect(rule).toContain(`"${example}"`)
  })

  it('asks for no gender when the artist chose neutral', () => {
    const rule = voiceFormRule('NEUTRAL', 'uk')
    expect(rule).toContain('do not show their gender')
    expect(rule).toBe(voiceFormRule('NEUTRAL', 'pl'))
  })
})
