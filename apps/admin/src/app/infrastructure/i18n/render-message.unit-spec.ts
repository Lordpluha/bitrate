import { parse, type Select } from '@messageformat/parser'
import { describe, expect, it } from 'vitest'
import { createMessageLocale, type MessageParams, renderMessage } from './render-message'

const render = (message: string, params: MessageParams, lang = 'en') =>
  renderMessage(parse(message), params, createMessageLocale(lang))

function firstArgument(message: string): Select {
  const [token] = parse(message)
  if (token?.type !== 'select' && token?.type !== 'plural') throw new Error('Not a select message')
  return token
}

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

  it('picks ordinal forms for selectordinal', () => {
    const message = '{place, selectordinal, one {#st} two {#nd} few {#rd} other {#th}}'

    expect(render(message, { place: 2 })).toBe('2nd')
    expect(render(message, { place: 3 })).toBe('3rd')
  })

  it('subtracts the offset before choosing the category and formatting #', () => {
    const message =
      '{count, plural, offset:1 =0 {Nobody} =1 {You} one {You and # other} other {You and # others}}'

    expect(render(message, { count: 2 })).toBe('You and 1 other')
    expect(render(message, { count: 4 })).toBe('You and 3 others')
  })

  it('keeps the plural count for # inside a nested select', () => {
    const message = '{count, plural, other {{role, select, admin {# admins} other {# people}}}}'

    expect(render(message, { count: 5, role: 'admin' })).toBe('5 admins')
  })

  it('prints # literally when no count is in scope', () => {
    const tokens = firstArgument('{count, plural, other {#}}').cases[0]?.tokens ?? []

    expect(renderMessage(tokens, {}, createMessageLocale('en'))).toBe('#')
  })

  it('renders nothing when no case matches and there is no other case', () => {
    const select = firstArgument('{role, select, admin {Admin} other {Staff}}')
    const withoutOther = {
      ...select,
      cases: select.cases.filter((option) => option.key !== 'other'),
    }

    expect(renderMessage([withoutOther], { role: 'guest' }, createMessageLocale('en'))).toBe('')
  })
})
