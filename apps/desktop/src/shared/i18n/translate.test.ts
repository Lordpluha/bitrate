import { describe, expect, it } from 'vitest'
import { translate } from './translate'
import type { MessageKey } from './types'

const english = { common: { hello: 'Hello, {name}', only: 'English only' } }
const ukrainian = { common: { hello: 'Привіт, {name}' } }

describe('translate', () => {
  it('fills placeholders in the chosen language', () => {
    expect(translate(ukrainian, english, 'common.hello' as MessageKey, { name: 'Ада' })).toBe(
      'Привіт, Ада',
    )
  })

  it('falls back to English for a key the language lacks', () => {
    expect(translate(ukrainian, english, 'common.only' as MessageKey)).toBe('English only')
  })

  it('shows the key itself when no language has it', () => {
    expect(translate(ukrainian, english, 'common.missing' as MessageKey)).toBe('common.missing')
  })

  it('leaves unknown placeholders in place', () => {
    expect(translate(english, english, 'common.hello' as MessageKey, {})).toBe('Hello, {name}')
  })

  it('keeps placeholders when no params are given', () => {
    expect(translate(ukrainian, english, 'common.hello' as MessageKey)).toBe('Привіт, {name}')
  })

  it('treats a section, not a message, as missing', () => {
    expect(translate(ukrainian, english, 'common' as MessageKey)).toBe('common')
  })

  it('does not read characters out of a message string', () => {
    expect(translate(ukrainian, english, 'common.hello.0' as MessageKey)).toBe('common.hello.0')
  })

  it('treats a key below a missing section as missing', () => {
    expect(translate(ukrainian, english, 'nothing.deeper' as MessageKey)).toBe('nothing.deeper')
  })
})
