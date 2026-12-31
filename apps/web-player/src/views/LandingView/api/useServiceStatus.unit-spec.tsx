import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const { useQuery } = vi.hoisted(() => ({ useQuery: vi.fn() }))

vi.mock('@shared/api/client', () => ({ useQuery }))

import {
  advance,
  apiPending,
  apiReady,
  fetchMock,
  healthAnswers,
  renderStatus,
} from './useServiceStatus.fixture'

const NOW = 1_000_000

describe('useServiceStatus — API readiness and summary', () => {
  beforeEach(() => {
    vi.useFakeTimers({ now: NOW })
    vi.stubGlobal('fetch', fetchMock)
    healthAnswers({ body: { webArtists: 'ok' } })
  })
  afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllGlobals()
    fetchMock.mockReset()
    useQuery.mockReset()
  })

  it('polls API readiness every minute, only in the foreground, once, without a toast', () => {
    useQuery.mockReturnValue(apiPending)
    renderStatus()

    expect(useQuery).toHaveBeenCalledWith(
      'get',
      '/api/v1/health/ready',
      {},
      {
        refetchInterval: 60_000,
        refetchIntervalInBackground: false,
        retry: false,
        meta: { suppressErrorToast: true },
      },
    )
  })

  it('lists every service, all checking at first', () => {
    useQuery.mockReturnValue(apiPending)
    const { result } = renderStatus()

    expect(result.current.rows).toEqual([
      { id: 'api', state: 'checking' },
      { id: 'web', state: 'checking' },
      { id: 'artists', state: 'checking' },
      { id: 'support', state: 'checking' },
      { id: 'notifications', state: 'checking' },
    ])
    expect(result.current.state).toBe('checking')
  })

  it('summarises one failing service as degraded', async () => {
    useQuery.mockReturnValue({
      ...apiReady,
      isSuccess: false,
      error: new TypeError('fetch failed'),
    })
    const { result } = renderStatus()
    await advance()

    expect(result.current.rows.map((row) => row.state)).toEqual([
      'unreachable',
      'operational',
      'operational',
    ])
    expect(result.current.state).toBe('degraded')
  })

  it('has no check time before anything answered', () => {
    useQuery.mockReturnValue(apiPending)
    const { result } = renderStatus()

    expect(result.current.checkedAt).toBeNull()
  })

  it('reports the latest answer as the check time', () => {
    useQuery.mockReturnValue({ ...apiReady, dataUpdatedAt: 5_000 })
    const { result } = renderStatus()

    expect(result.current.checkedAt).toBe(5_000)
  })

  it('counts a failed answer as a check too', () => {
    useQuery.mockReturnValue({
      ...apiPending,
      isPending: false,
      error: new TypeError('fetch failed'),
      errorUpdatedAt: 7_000,
    })
    const { result } = renderStatus()

    expect(result.current.checkedAt).toBe(7_000)
  })

  it('moves the check time on when the health route answers later', async () => {
    useQuery.mockReturnValue({ ...apiReady, dataUpdatedAt: 5_000 })
    const { result } = renderStatus()
    await advance()

    expect(result.current.checkedAt).toBe(NOW)
  })
})
