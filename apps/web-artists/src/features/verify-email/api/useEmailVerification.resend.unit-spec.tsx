import { apiBaseUrl } from '@shared/api'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { RATE_LIMITED } from './useEmailVerification'
import {
  fetchMock,
  lastRequest,
  renderVerification,
  respond,
} from './useEmailVerification.fixture'

const email = 'artist@example.com'

describe('useEmailVerification resend', () => {
  beforeEach(() => {
    fetchMock.mockReset()
    vi.stubGlobal('fetch', fetchMock)
  })
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('posts the email to the resend endpoint', async () => {
    respond(200, { delivery: 'email' })
    await renderVerification().resend.mutateAsync(email)
    const { url, init } = lastRequest()
    expect(url).toBe(`${apiBaseUrl}/api/v1/artists/auth/verify-email/resend`)
    expect(init).toMatchObject({
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email }),
    })
  })

  it.each(['email', 'development', 'unavailable'])(
    'returns the %s delivery channel',
    async (delivery) => {
      respond(200, { delivery })
      await expect(
        renderVerification().resend.mutateAsync(email),
      ).resolves.toBe(delivery)
    },
  )

  it.each([
    ['an unknown channel', { delivery: 'sms' }],
    ['a missing channel', {}],
    ['an empty body', undefined],
  ])('rejects %s as a failed resend', async (_case, body) => {
    respond(200, body)
    await expect(
      renderVerification().resend.mutateAsync(email),
    ).rejects.toThrow(new Error('auth.verify.resendFailed'))
  })

  it('reports a network failure as a failed resend', async () => {
    fetchMock.mockRejectedValue(new TypeError('offline'))
    await expect(
      renderVerification().resend.mutateAsync(email),
    ).rejects.toThrow(new Error('auth.verify.resendFailed'))
  })

  it('reports rate limiting', async () => {
    respond(429)
    await expect(
      renderVerification().resend.mutateAsync(email),
    ).rejects.toThrow(new Error(RATE_LIMITED))
  })

  it.each([400, 500])(
    'reports status %i as a failed resend',
    async (status) => {
      respond(status)
      await expect(
        renderVerification().resend.mutateAsync(email),
      ).rejects.toThrow(new Error('auth.verify.resendFailed'))
    },
  )
})
