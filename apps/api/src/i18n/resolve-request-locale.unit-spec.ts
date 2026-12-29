import { describe, expect, it } from '@jest/globals'
import type { Request } from 'express'
import { resolveRequestLocale } from './resolve-request-locale'

function request(parts: { headers?: Record<string, unknown>; query?: Record<string, unknown> }) {
  return parts as unknown as Request
}

describe('resolveRequestLocale', () => {
  it('falls back to English when there is no request', () => {
    expect(resolveRequestLocale(undefined)).toBe('en')
  })

  it('uses the Accept-Language header', () => {
    expect(
      resolveRequestLocale(request({ headers: { 'accept-language': 'uk-UA,uk;q=0.9' } })),
    ).toBe('uk')
  })

  it('uses the first value of a repeated Accept-Language header', () => {
    expect(resolveRequestLocale(request({ headers: { 'accept-language': ['pl-PL', 'uk'] } }))).toBe(
      'pl',
    )
  })

  it('prefers the header over the query param', () => {
    const req = request({ headers: { 'accept-language': 'pl' }, query: { lang: 'uk' } })
    expect(resolveRequestLocale(req)).toBe('pl')
  })

  it('uses ?lang= when the header is absent', () => {
    expect(resolveRequestLocale(request({ headers: {}, query: { lang: 'uk' } }))).toBe('uk')
  })

  it('tolerates a request without headers', () => {
    expect(resolveRequestLocale(request({ query: { lang: 'pl' } }))).toBe('pl')
  })

  it('tolerates a request without a query', () => {
    expect(resolveRequestLocale(request({ headers: {} }))).toBe('en')
  })

  it('ignores a non-string ?lang= value', () => {
    expect(resolveRequestLocale(request({ headers: {}, query: { lang: ['uk'] } }))).toBe('en')
  })
})
