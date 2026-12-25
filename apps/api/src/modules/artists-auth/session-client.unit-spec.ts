import { describe, expect, it } from '@jest/globals'
import type { Request } from 'express'
import { sessionClient } from './session-client'

const requestWith = (headers: Record<string, string>) => ({ headers }) as unknown as Request

describe('sessionClient', () => {
  it('records the user agent without surrounding whitespace', () => {
    expect(sessionClient(requestWith({ 'user-agent': '  Firefox/130  ' }))).toEqual({
      userAgent: 'Firefox/130',
    })
  })

  it('records nothing for a blank user agent', () => {
    expect(sessionClient(requestWith({ 'user-agent': '   ' }))).toEqual({})
  })

  it('records nothing when the request has no user agent', () => {
    expect(sessionClient(requestWith({}))).toEqual({})
  })

  it('cuts an oversized user agent to 512 characters', () => {
    const userAgent = 'x'.repeat(600)

    expect(sessionClient(requestWith({ 'user-agent': userAgent }))).toEqual({
      userAgent: 'x'.repeat(512),
    })
  })
})
