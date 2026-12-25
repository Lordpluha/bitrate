import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  API_URL,
  callsTo,
  expiredSession,
  loadFetchClient,
  PLAYER_URL,
  REFRESH_URL,
  stubFetch,
  stubWindowAt,
} from './fetchClient.fixtures'

const QUEUE_URL = `${API_URL}/api/v1/me/queue`

afterEach(() => {
  vi.unstubAllGlobals()
  vi.unstubAllEnvs()
})

describe('session refresh sharing', () => {
  it('runs one refresh for 401s that arrive together', async () => {
    stubWindowAt('/main')
    const calls = stubFetch(expiredSession(200))
    const { fetchWithAuthRefresh } = await loadFetchClient()

    const responses = await Promise.all([
      fetchWithAuthRefresh(PLAYER_URL),
      fetchWithAuthRefresh(QUEUE_URL),
    ])

    expect(responses.map((response) => response.status)).toEqual([200, 200])
    expect(callsTo(calls, REFRESH_URL)).toHaveLength(1)
  })

  it('refreshes again for a 401 after the previous refresh settled', async () => {
    stubWindowAt('/main')
    const calls = stubFetch(expiredSession(200))
    const { fetchWithAuthRefresh } = await loadFetchClient()

    await fetchWithAuthRefresh(PLAYER_URL)
    await fetchWithAuthRefresh(QUEUE_URL)

    expect(callsTo(calls, REFRESH_URL)).toHaveLength(2)
  })
})
