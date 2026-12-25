import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const { useQuery } = vi.hoisted(() => ({ useQuery: vi.fn() }))

vi.mock('@shared/api/client', () => ({ useQuery }))

import {
  advance,
  apiReady,
  fetchMock,
  healthAnswers,
  renderStatus,
  setTabVisible,
} from './useServiceStatus.fixture'

const POLL_MS = 60_000

const stateOf = (
  rows: ReturnType<typeof renderStatus>['result']['current']['rows'],
  id: 'api' | 'web' | 'artists',
) => rows.find((row) => row.id === id)?.state

describe('useServiceStatus — the web player health route', () => {
  beforeEach(() => {
    vi.useFakeTimers({ now: 1_000_000 })
    vi.stubGlobal('fetch', fetchMock)
    useQuery.mockReturnValue(apiReady)
  })
  afterEach(() => {
    setTabVisible(undefined)
    vi.useRealTimers()
    vi.unstubAllGlobals()
    fetchMock.mockReset()
    useQuery.mockReset()
  })

  it('asks its own health route, uncached, and reports both frontends up', async () => {
    healthAnswers({ body: { webArtists: 'ok' } })
    const { result } = renderStatus()
    await advance()

    expect(fetchMock).toHaveBeenCalledWith('/api/health', {
      cache: 'no-store',
    })
    expect(stateOf(result.current.rows, 'web')).toBe('operational')
    expect(stateOf(result.current.rows, 'artists')).toBe('operational')
    expect(result.current.state).toBe('operational')
  })

  it('reports the artist portal down while the web player answers', async () => {
    healthAnswers({ body: { webArtists: 'down' } })
    const { result } = renderStatus()
    await advance()

    expect(stateOf(result.current.rows, 'web')).toBe('operational')
    expect(stateOf(result.current.rows, 'artists')).toBe('unreachable')
  })

  it('treats an error status from the route as the web player being down', async () => {
    healthAnswers({ body: { webArtists: 'ok' }, status: 500 })
    const { result } = renderStatus()
    await advance()

    expect(stateOf(result.current.rows, 'web')).toBe('unreachable')
    expect(stateOf(result.current.rows, 'artists')).toBe('unreachable')
  })

  it('rejects a report it does not understand', async () => {
    healthAnswers({ body: { webArtists: 'maybe' } })
    const { result } = renderStatus()
    await advance()

    expect(stateOf(result.current.rows, 'web')).toBe('unreachable')
  })

  it('reports a failure at once instead of retrying', async () => {
    fetchMock.mockRejectedValue(new TypeError('fetch failed'))
    const { result } = renderStatus()
    await advance(10)

    expect(stateOf(result.current.rows, 'web')).toBe('unreachable')
    expect(fetchMock).toHaveBeenCalledOnce()
  })

  it('asks again every minute while the tab is visible', async () => {
    healthAnswers({ body: { webArtists: 'ok' } })
    renderStatus()
    await advance()
    expect(fetchMock).toHaveBeenCalledTimes(1)

    await advance(POLL_MS)

    expect(fetchMock).toHaveBeenCalledTimes(2)
  })

  it('stops asking while the tab is in the background', async () => {
    healthAnswers({ body: { webArtists: 'ok' } })
    setTabVisible(false)
    renderStatus()
    await advance()

    await advance(POLL_MS * 2)

    expect(fetchMock).toHaveBeenCalledTimes(1)
  })

  it('keeps its failures out of the error toasts', async () => {
    healthAnswers({ body: { webArtists: 'ok' } })
    const { client } = renderStatus()
    await advance()

    const query = client
      .getQueryCache()
      .find({ queryKey: ['landing', 'front-health'], exact: true })
    expect(query?.meta).toEqual({ suppressErrorToast: true })
  })
})
