import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const { useQuery } = vi.hoisted(() => ({ useQuery: vi.fn() }))

vi.mock('@shared/api/client', () => ({ useQuery }))

import {
  advance,
  apiReady,
  fetchMock,
  healthAnswers,
  renderStatus,
} from './useServiceStatus.fixture'

const statesAfter = async (body: unknown) => {
  healthAnswers({ body })
  const { result } = renderStatus()
  await advance()
  return {
    state: result.current.state,
    rows: Object.fromEntries(
      result.current.rows.map((row) => [row.id, row.state]),
    ),
  }
}

describe('useServiceStatus — support chat and notifications', () => {
  beforeEach(() => {
    vi.useFakeTimers({ now: 1_000_000 })
    vi.stubGlobal('fetch', fetchMock)
    useQuery.mockReturnValue(apiReady)
  })
  afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllGlobals()
    fetchMock.mockReset()
    useQuery.mockReset()
  })

  it('lists both after the artist portal when the report covers them', async () => {
    const { state, rows } = await statesAfter({
      webArtists: 'ok',
      supportChat: 'ok',
      notifications: 'ok',
    })

    expect(Object.keys(rows)).toEqual([
      'api',
      'web',
      'artists',
      'support',
      'notifications',
    ])
    expect(state).toBe('operational')
  })

  it('tells a degraded service from an unreachable one', async () => {
    const { state, rows } = await statesAfter({
      webArtists: 'ok',
      supportChat: 'down',
      notifications: 'degraded',
    })

    expect(rows).toMatchObject({
      artists: 'operational',
      support: 'unreachable',
      notifications: 'degraded',
    })
    expect(state).toBe('degraded')
  })

  it('hides a service this deployment does not run', async () => {
    const { state, rows } = await statesAfter({ webArtists: 'ok' })

    expect(Object.keys(rows)).toEqual(['api', 'web', 'artists'])
    expect(state).toBe('operational')
  })
})
