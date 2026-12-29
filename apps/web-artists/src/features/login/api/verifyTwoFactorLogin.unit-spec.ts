import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { verifyTwoFactorLogin } from './verifyTwoFactorLogin'

type TwoFactorHandler = ((input: {
  data: { code: string }
}) => Promise<{ success: boolean; message?: string }>) & {
  serverFnOptions: unknown
}

const server = vi.hoisted(() => ({
  appendResponseHeader: vi.fn(),
  getCookie: vi.fn(),
  setResponseHeader: vi.fn(),
}))
vi.mock('@tanstack/react-start/server', () => server)
vi.mock('@shared/auth/artistApiUrl', () => ({
  getArtistApiUrl: () => 'https://api.bitrate.test',
}))

/**
 * Turns the builder chain into the bare handler, keeping the options it was created with.
 * `createIsomorphicFn` is only here for the `@shared/i18n` barrel, which calls it on import.
 */
vi.mock('@tanstack/react-start', () => ({
  createServerFn: (serverFnOptions: unknown) => {
    const builder = {
      validator: () => builder,
      handler: (fn: object) => Object.assign(fn, { serverFnOptions }),
    }
    return builder
  },
  createIsomorphicFn: () => ({
    server: () => ({ client: () => () => 'en' }),
  }),
}))

const verify = verifyTwoFactorLogin as unknown as TwoFactorHandler
const fetchMock = vi.fn()

function upstream(status: number, cookies: string[] = []) {
  return {
    status,
    ok: status >= 200 && status < 300,
    headers: { getSetCookie: () => cookies },
  }
}

describe('verifyTwoFactorLogin', () => {
  beforeEach(() => {
    vi.stubGlobal('fetch', fetchMock)
    server.getCookie.mockReturnValue('pending-token-1')
  })

  afterEach(() => {
    vi.unstubAllGlobals()
    vi.resetAllMocks()
  })

  it('is a POST server function so the code never lands in a URL', () => {
    expect(verify.serverFnOptions).toEqual({ method: 'POST' })
  })

  it('marks the response private and uncacheable', async () => {
    server.getCookie.mockReturnValue(undefined)

    await verify({ data: { code: '123456' } })

    expect(server.setResponseHeader).toHaveBeenCalledWith(
      'Cache-Control',
      'private, no-store',
    )
  })

  it('reports an expired challenge without calling the API when no pending token exists', async () => {
    server.getCookie.mockReturnValue(undefined)

    const result = await verify({ data: { code: '123456' } })

    expect(server.getCookie).toHaveBeenCalledWith('pending_2fa_token')
    expect(result).toEqual({
      success: false,
      message: 'auth.twoFactor.expired',
    })
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('posts the pending token and code as JSON to the verify endpoint', async () => {
    fetchMock.mockResolvedValue(upstream(200))

    await verify({ data: { code: '654321' } })

    expect(fetchMock).toHaveBeenCalledTimes(1)
    const [url, init] = fetchMock.mock.calls[0]
    expect(String(url)).toBe(
      'https://api.bitrate.test/api/v1/artists/auth/2fa/verify-login',
    )
    expect(init).toMatchObject({
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      cache: 'no-store',
      redirect: 'error',
    })
    expect(init.signal).toBeInstanceOf(AbortSignal)
    expect(JSON.parse(init.body)).toEqual({
      pendingToken: 'pending-token-1',
      code: '654321',
    })
  })

  it('forwards the session cookies and succeeds when the API accepts the code', async () => {
    const cookies = ['access=a; HttpOnly', 'refresh=r; HttpOnly']
    fetchMock.mockResolvedValue(upstream(200, cookies))

    const result = await verify({ data: { code: '123456' } })

    expect(result).toEqual({ success: true })
    expect(server.appendResponseHeader).toHaveBeenCalledWith(
      'Set-Cookie',
      cookies,
    )
  })

  it.each([401, 403])(
    'reports an invalid code when the API answers %i',
    async (status) => {
      fetchMock.mockResolvedValue(upstream(status))

      const result = await verify({ data: { code: '123456' } })

      expect(result).toEqual({
        success: false,
        message: 'auth.twoFactor.invalidCode',
      })
      expect(server.appendResponseHeader).not.toHaveBeenCalled()
    },
  )

  it.each([400, 429, 500])(
    'reports a generic failure when the API answers %i',
    async (status) => {
      fetchMock.mockResolvedValue(upstream(status, ['leak=1']))

      const result = await verify({ data: { code: '123456' } })

      expect(result).toEqual({
        success: false,
        message: 'auth.twoFactor.failed',
      })
      expect(server.appendResponseHeader).not.toHaveBeenCalled()
    },
  )

  it('reports a generic failure when the request itself fails', async () => {
    fetchMock.mockRejectedValue(new Error('connect ECONNREFUSED 10.0.0.5'))

    const result = await verify({ data: { code: '123456' } })

    expect(result).toEqual({
      success: false,
      message: 'auth.twoFactor.failed',
    })
  })
})
