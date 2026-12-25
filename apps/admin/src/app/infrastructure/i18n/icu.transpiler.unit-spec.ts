import { TestBed } from '@angular/core/testing'
import { beforeEach, describe, expect, it } from 'vitest'
import { IcuTranspiler } from './icu.transpiler'

const TRACKS = '{count, plural, one {# трек} few {# треки} many {# треків} other {# треку}}'

describe('IcuTranspiler', () => {
  let transpiler: IcuTranspiler

  beforeEach(() => {
    TestBed.resetTestingModule()
    TestBed.configureTestingModule({ providers: [IcuTranspiler] })
    transpiler = TestBed.inject(IcuTranspiler)
  })

  const transpile = (value: unknown, params?: Record<string, unknown>) =>
    transpiler.transpile({ value, params, translation: {}, key: 'key' })

  it('renders ICU plurals with the given params', () => {
    const message = '{count, plural, one {# artist} other {# artists}}'

    expect(transpile(message, { count: 1 })).toBe('1 artist')
    expect(transpile(message, { count: 4 })).toBe('4 artists')
  })

  it('renders the same message again from its cached parse', () => {
    const message = '{count, plural, one {# artist} other {# artists}}'

    transpile(message, { count: 1 })

    expect(transpile(message, { count: 2 })).toBe('2 artists')
  })

  it('renders a plain message without params', () => {
    expect(transpile('Users')).toBe('Users')
  })

  it('follows the plural rules of the language it was switched to', () => {
    expect(transpile(TRACKS, { count: 3 })).toBe('3 треку')

    transpiler.onLangChanged('uk')

    expect(transpile(TRACKS, { count: 3 })).toBe('3 треки')
  })

  it.each([42, null, ''])('hands back a non-message value (%j) unchanged', (value) => {
    expect(transpile(value)).toBe(value)
  })
})
