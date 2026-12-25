import { apiBaseUrl } from '@shared/api'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { RATE_LIMITED } from './useEmailVerification'
import {
  fetchMock,
  lastRequest,
  renderVerification,
  respond,
} from './useEmailVerification.fixture'

const byToken = { token: 'tok-1' }
const byCode = { email: 'artist@example.com', code: '123456' }

describe('useEmailVerification verify', () => {
  beforeEach(() => {
    fetchMock.mockReset()
    vi.stubGlobal('fetch', fetchMock)
  })
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('posts a link token to the verify endpoint as JSON with credentials', async () => {
    respond(204)
    await expect(
      renderVerification().verify.mutateAsync(byToken),
    ).resolves.toBeUndefined()
    const { url, init } = lastRequest()
    expect(url).toBe(`${apiBaseUrl}/api/v1/artists/auth/verify-email`)
    expect(init).toMatchObject({
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(byToken),
    })
    expect(init?.signal).toBeInstanceOf(AbortSignal)
  })

  it('posts an email and code to the code endpoint', async () => {
    respond(204)
    await expect(
      renderVerification().verify.mutateAsync(byCode),
    ).resolves.toBeUndefined()
    const { url, init } = lastRequest()
    expect(url).toBe(`${apiBaseUrl}/api/v1/artists/auth/verify-email/code`)
    expect(init?.body).toBe(JSON.stringify(byCode))
  })

  it('resolves without reading a body on success', async () => {
    respond(200, { delivery: 'email' })
    await expect(
      renderVerification().verify.mutateAsync(byToken),
    ).resolves.toBeUndefined()
  })

  it('reports a network failure as a failed verification', async () => {
    fetchMock.mockRejectedValue(new TypeError('offline'))
    await expect(
      renderVerification().verify.mutateAsync(byToken),
    ).rejects.toThrow(new Error('auth.verify.verifyFailed'))
  })

  it.each([
    ['a link token', byToken],
    ['a code', byCode],
  ])('reports rate limiting for %s', async (_case, body) => {
    respond(429)
    await expect(renderVerification().verify.mutateAsync(body)).rejects.toThrow(
      new Error(RATE_LIMITED),
    )
  })

  it('rejects an invalid link', async () => {
    respond(400)
    await expect(
      renderVerification().verify.mutateAsync(byToken),
    ).rejects.toThrow(new Error('auth.verify.linkInvalid'))
  })

  it('rejects an invalid code', async () => {
    respond(400)
    await expect(
      renderVerification().verify.mutateAsync(byCode),
    ).rejects.toThrow(new Error('auth.verify.codeInvalid'))
  })

  it.each([401, 404, 500])(
    'reports status %i as a failed verification',
    async (status) => {
      respond(status)
      await expect(
        renderVerification().verify.mutateAsync(byCode),
      ).rejects.toThrow(new Error('auth.verify.verifyFailed'))
    },
  )
})
