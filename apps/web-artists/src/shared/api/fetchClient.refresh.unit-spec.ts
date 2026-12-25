import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  apiOrigin,
  loadFetchClient,
  sentRequest,
  status,
} from './fetchClient.fixture'

afterEach(() => {
  vi.unstubAllGlobals()
  vi.unstubAllEnvs()
  vi.restoreAllMocks()
})

describe('apiBaseUrl', () => {
  it('drops only the trailing slash of the configured API address', async () => {
    const { apiBaseUrl } = await loadFetchClient()

    expect(apiBaseUrl).toBe(apiOrigin)
  })
})

describe('refreshToken', () => {
  it('posts the cookie session to the refresh endpoint as JSON', async () => {
    const { refreshToken, fetchMock } = await loadFetchClient(status(200))

    await expect(refreshToken()).resolves.toBe(true)

    const request = sentRequest(fetchMock, 0)
    expect(request.url).toBe(`${apiOrigin}/api/v1/artists/auth/refresh`)
    expect(request.method).toBe('POST')
    expect(request.credentials).toBe('include')
    expect(request.headers.get('Content-Type')).toBe('application/json')
  })

  it('reports a rejected refresh as a failure', async () => {
    const { refreshToken } = await loadFetchClient(status(401))

    await expect(refreshToken()).resolves.toBe(false)
  })

  it('reports a network error as a failure and logs it', async () => {
    const { refreshToken, fetchMock } = await loadFetchClient()
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {})
    fetchMock.mockRejectedValueOnce(new TypeError('offline'))

    await expect(refreshToken()).resolves.toBe(false)
    expect(consoleError).toHaveBeenCalled()
  })

  it('shares one attempt between concurrent callers', async () => {
    const { refreshToken, fetchMock } = await loadFetchClient(status(200))

    const results = await Promise.all([refreshToken(), refreshToken()])

    expect(results).toEqual([true, true])
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })

  it('starts a new attempt once the previous one has settled', async () => {
    const { refreshToken, fetchMock } = await loadFetchClient(
      status(401),
      status(200),
    )

    await expect(refreshToken()).resolves.toBe(false)
    await expect(refreshToken()).resolves.toBe(true)
    expect(fetchMock).toHaveBeenCalledTimes(2)
  })
})
