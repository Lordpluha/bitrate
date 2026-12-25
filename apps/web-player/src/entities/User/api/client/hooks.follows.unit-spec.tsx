import { waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock(
  '@shared/api/client',
  async () => (await import('./hooks.fixtures')).apiClientMock,
)

import { ApiRequestError } from '@shared/api/errors'
import { useUserFollows } from './hooks'
import {
  answer,
  api,
  createTestClient,
  followedPage,
  followedRow,
  renderWithClient,
} from './hooks.fixtures'

beforeEach(() => {
  vi.clearAllMocks()
  api.GET.mockReset()
})

describe.each([
  { kind: 'followers' as const, path: '/api/v1/users/{id}/followers' },
  { kind: 'following' as const, path: '/api/v1/users/{id}/following' },
])('useUserFollows($kind)', ({ kind, path }) => {
  it('loads the first page of twenty from its own endpoint', async () => {
    api.GET.mockResolvedValue(answer(200, followedPage(['f1'], 1, 1)))
    const { client, result } = renderWithClient(() =>
      useUserFollows({ kind, userId: 'u1' }),
    )

    await waitFor(() => expect(result.current.isSuccess).toBe(true))

    expect(api.GET).toHaveBeenCalledTimes(1)
    expect(api.GET).toHaveBeenCalledWith(path, {
      params: { path: { id: 'u1' }, query: { limit: 20, page: 1 } },
    })
    const expected = {
      data: [followedRow('f1')],
      isHidden: false,
      limit: 100,
      page: 1,
      total: 1,
    }
    expect(result.current.data).toEqual(expected)
    expect(
      client.getQueryData(['users', 'follows', 'u1', kind, { limit: 20 }]),
    ).toEqual(expected)
  })

  it('passes the requested page size', async () => {
    api.GET.mockResolvedValue(answer(200, followedPage([], 1, 0)))
    const { result } = renderWithClient(() =>
      useUserFollows({ kind, limit: 5, userId: 'u1' }),
    )

    await waitFor(() => expect(result.current.isSuccess).toBe(true))

    expect(api.GET).toHaveBeenCalledWith(path, {
      params: { path: { id: 'u1' }, query: { limit: 5, page: 1 } },
    })
  })

  it('reports a private list as hidden instead of failing', async () => {
    api.GET.mockResolvedValue(answer(403))
    const { result } = renderWithClient(() =>
      useUserFollows({ kind, userId: 'u1' }),
    )

    await waitFor(() => expect(result.current.isSuccess).toBe(true))

    expect(result.current.data).toEqual({ isHidden: true })
  })

  it('fails once with the API status, without retrying', async () => {
    api.GET.mockResolvedValue(answer(500))
    const client = createTestClient({ queries: { retry: 3, retryDelay: 0 } })
    const { result } = renderWithClient(
      () => useUserFollows({ kind, userId: 'u1' }),
      client,
    )

    await waitFor(() => expect(result.current.isError).toBe(true))

    expect(result.current.error).toBeInstanceOf(ApiRequestError)
    expect(result.current.error).toMatchObject({ status: 500 })
    expect(api.GET).toHaveBeenCalledTimes(1)
  })

  it('does not ask the API without a person', () => {
    const { result } = renderWithClient(() =>
      useUserFollows({ kind, userId: '' }),
    )

    expect(result.current.fetchStatus).toBe('idle')
    expect(api.GET).not.toHaveBeenCalled()
  })
})
