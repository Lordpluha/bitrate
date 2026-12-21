import { apiFetch } from './api-fetch'
import { refreshSession } from './refresh-session'
import { sessionEvents } from './session-events'

jest.mock('./refresh-session', () => ({ refreshSession: jest.fn() }))

const refresh = jest.mocked(refreshSession)

describe('apiFetch', () => {
  const fetchMock = jest.fn()
  const expired = jest.fn()
  let stopListening: () => void

  beforeEach(() => {
    fetchMock.mockReset()
    refresh.mockReset()
    expired.mockReset()
    global.fetch = fetchMock
    stopListening = sessionEvents.onExpired(expired)
  })

  afterEach(() => stopListening())

  it('sends the request to the API with the session cookie', async () => {
    const ok = new Response(null, { status: 200 })
    fetchMock.mockResolvedValue(ok)

    await expect(apiFetch('/api/v1/albums/1')).resolves.toBe(ok)
    expect(fetchMock).toHaveBeenCalledWith('https://api.test/api/v1/albums/1', { credentials: 'include' })
    expect(refresh).not.toHaveBeenCalled()
    expect(expired).not.toHaveBeenCalled()
  })

  it('returns a non-401 failure as is, without refreshing', async () => {
    const notFound = new Response(null, { status: 404 })
    fetchMock.mockResolvedValue(notFound)

    await expect(apiFetch('/missing')).resolves.toBe(notFound)
    expect(fetchMock).toHaveBeenCalledTimes(1)
    expect(refresh).not.toHaveBeenCalled()
  })

  it('replays the request after a successful refresh', async () => {
    const replayed = new Response(null, { status: 200 })
    fetchMock.mockResolvedValueOnce(new Response(null, { status: 401 })).mockResolvedValueOnce(replayed)
    refresh.mockResolvedValue(true)

    await expect(apiFetch('/me')).resolves.toBe(replayed)
    expect(fetchMock).toHaveBeenCalledTimes(2)
    expect(fetchMock).toHaveBeenLastCalledWith('https://api.test/me', { credentials: 'include' })
    expect(expired).not.toHaveBeenCalled()
  })

  it('reports the session expired and returns the 401 when the refresh fails', async () => {
    const unauthorized = new Response(null, { status: 401 })
    fetchMock.mockResolvedValue(unauthorized)
    refresh.mockResolvedValue(false)

    await expect(apiFetch('/me')).resolves.toBe(unauthorized)
    expect(fetchMock).toHaveBeenCalledTimes(1)
    expect(expired).toHaveBeenCalledTimes(1)
  })
})
