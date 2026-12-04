import { parse } from '@messageformat/parser'
import { describe, expect, it } from 'vitest'
import { createMessageLocale, type MessageParams, renderMessage } from './render-message'

const render = (message: string, params: MessageParams, lang = 'en') =>
  renderMessage(parse(message), params, createMessageLocale(lang))

describe('renderMessage', () => {
  it('fills placeholders', () => {
    expect(render('{kind} by {artist}', { kind: 'Single', artist: 'Onuka' })).toBe(
      'Single by Onuka',
    )
  })

  it('picks the plural form by the language rules and formats the count', () => {
    const message = '{count, plural, one {# трек} few {# треки} many {# треків} other {# треку}}'

    expect(render(message, { count: 21 }, 'uk')).toBe('21 трек')
    expect(render(message, { count: 3 }, 'uk')).toBe('3 треки')
    expect(render(message, { count: 11 }, 'uk')).toBe('11 треків')
  })

  it('prefers an exact case over the plural category', () => {
    const message = '{count, plural, =0 {None} one {# artist} other {# artists}}'

    expect(render(message, { count: 0 })).toBe('None')
    expect(render(message, { count: 1200 })).toBe('1,200 artists')
  })

  it('falls back to other in a select', () => {
    const message = '{role, select, admin {Admin} other {Staff}}'

    expect(render(message, { role: 'admin' })).toBe('Admin')
    expect(render(message, { role: 'guest' })).toBe('Staff')
  })

  it('rejects a formatter it cannot apply instead of printing a wrong value', () => {
    expect(() => render('{when, date}', { when: 0 })).toThrow('Unsupported message formatter: date')
  })
})
