import type { QueryKey, UseQueryResult } from '@tanstack/react-query'
import { waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const api = vi.hoisted(() => ({ GET: vi.fn(), PUT: vi.fn() }))

vi.mock('@/shared/api/client', () => ({ clientFetchClient: api }))

import { ApiRequestError } from '@/shared/api/errors'
import { useMeSettings, useNotifications, useSubscription } from './hooks'
import { answer, meSettings, renderWithClient } from './hooks.fixtures'

const notifications = { data: [], limit: 20, page: 1, total: 0, unread: 0 }
const subscription = { plan: 'FREE', status: 'ACTIVE', userId: 'u1' }

/** A query hook of this file, with its request and cache contract. */
type QueryCase = {
  body: unknown
  disabled: () => UseQueryResult<unknown>
  hook: () => UseQueryResult<unknown>
  key: QueryKey
  name: string
  request: readonly unknown[]
  staleTime: number
}

beforeEach(() => {
  vi.clearAllMocks()
})

const cases: QueryCase[] = [
  {
    body: meSettings,
    hook: () => useMeSettings(),
    disabled: () => useMeSettings(false),
    key: ['me', 'settings'],
    name: 'useMeSettings',
    request: ['/api/v1/me/settings'],
    staleTime: 5 * 60_000,
  },
  {
    body: notifications,
    hook: () => useNotifications(),
    disabled: () => useNotifications(1, 20, false),
    key: ['me', 'notifications', { limit: 20, page: 1 }],
    name: 'useNotifications',
    request: [
      '/api/v1/me/notifications',
      { params: { query: { limit: 20, page: 1 } } },
    ],
    staleTime: 30_000,
  },
  {
    body: subscription,
    hook: () => useSubscription(),
    disabled: () => useSubscription(false),
    key: ['me', 'subscription'],
    name: 'useSubscription',
    request: ['/api/v1/me/subscription'],
    staleTime: 10 * 60_000,
  },
]

describe.each(cases)(
  '$name',
  ({ body, disabled, hook, key, request, staleTime }) => {
    it('loads its data into its cache by default', async () => {
      api.GET.mockResolvedValue(answer(200, body))
      const { client, result } = renderWithClient(hook)

      await waitFor(() => expect(result.current.isSuccess).toBe(true))

      expect(api.GET).toHaveBeenCalledWith(...request)
      expect(result.current.data).toEqual(body)
      expect(client.getQueryData(key)).toEqual(body)
    })

    it('keeps the data fresh for its stale time', () => {
      api.GET.mockResolvedValue(answer(200, body))
      const { client } = renderWithClient(hook)

      const query = client.getQueryCache().find({ queryKey: key })
      expect(query?.options).toMatchObject({ staleTime })
    })

    it('does not fetch while disabled', () => {
      api.GET.mockResolvedValue(answer(200, body))
      const { result } = renderWithClient(disabled)

      expect(result.current.fetchStatus).toBe('idle')
      expect(api.GET).not.toHaveBeenCalled()
    })

    it('fails with the API status when the request fails', async () => {
      api.GET.mockResolvedValue(answer(500, body))
      const { result } = renderWithClient(hook)

      await waitFor(() => expect(result.current.isError).toBe(true))

      expect(result.current.error).toBeInstanceOf(ApiRequestError)
      expect(result.current.error).toMatchObject({ status: 500 })
    })
  },
)

describe('useNotifications', () => {
  it('requests and caches the page and size it was given', async () => {
    const page = { ...notifications, limit: 5, page: 2 }
    api.GET.mockResolvedValue(answer(200, page))
    const { client, result } = renderWithClient(() => useNotifications(2, 5))

    await waitFor(() => expect(result.current.isSuccess).toBe(true))

    expect(api.GET).toHaveBeenCalledWith('/api/v1/me/notifications', {
      params: { query: { limit: 5, page: 2 } },
    })
    expect(
      client.getQueryData(['me', 'notifications', { limit: 5, page: 2 }]),
    ).toEqual(page)
  })
})
