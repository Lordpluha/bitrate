import { waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const api = vi.hoisted(() => ({ DELETE: vi.fn(), GET: vi.fn(), POST: vi.fn() }))

vi.mock('@shared/api/client', () => ({ clientFetchClient: api }))

import { ApiRequestError } from '@shared/api/errors'
import { useFriendRequests, useFriends } from './hooks'
import { answer, friendUser, renderWithClient } from './hooks.fixtures'

beforeEach(() => {
  vi.clearAllMocks()
})

describe('useFriends', () => {
  it('loads the friends into the friends list cache', async () => {
    api.GET.mockResolvedValue(
      answer(200, [
        {
          friendsSince: '2026-01-02T00:00:00.000Z',
          presence: { lastActiveAt: null, nowPlaying: null, status: 'away' },
          user: friendUser,
        },
      ]),
    )
    const { client, result } = renderWithClient(() => useFriends())

    await waitFor(() => expect(result.current.isSuccess).toBe(true))

    const expected = [
      {
        friendsSince: new Date('2026-01-02T00:00:00.000Z'),
        presence: { lastActiveAt: null, nowPlaying: null, status: 'away' },
        user: friendUser,
      },
    ]
    expect(api.GET).toHaveBeenCalledWith('/api/v1/me/friends')
    expect(result.current.data).toEqual(expected)
    expect(client.getQueryData(['friends', 'list'])).toEqual(expected)
  })

  it('keeps presence fresh by refetching every minute', () => {
    api.GET.mockResolvedValue(answer(200, []))
    const { client } = renderWithClient(() => useFriends())

    const query = client.getQueryCache().find({ queryKey: ['friends', 'list'] })
    expect(query?.options).toMatchObject({ refetchInterval: 60_000 })
  })

  it('fails with the API status when the list cannot be read', async () => {
    api.GET.mockResolvedValue(answer(500))
    const { result } = renderWithClient(() => useFriends())

    await waitFor(() => expect(result.current.isError).toBe(true))

    expect(result.current.error).toBeInstanceOf(ApiRequestError)
    expect(result.current.error).toMatchObject({ status: 500 })
  })
})

describe('useFriendRequests', () => {
  it.each(['incoming', 'outgoing'] as const)(
    'loads the %s requests into their own cache',
    async (direction) => {
      api.GET.mockResolvedValue(
        answer(200, [
          { createdAt: '2026-05-06T00:00:00.000Z', id: 'r1', user: friendUser },
        ]),
      )
      const { client, result } = renderWithClient(() =>
        useFriendRequests(direction),
      )

      await waitFor(() => expect(result.current.isSuccess).toBe(true))

      const expected = [
        {
          createdAt: new Date('2026-05-06T00:00:00.000Z'),
          id: 'r1',
          user: friendUser,
        },
      ]
      expect(api.GET).toHaveBeenCalledWith('/api/v1/me/friend-requests', {
        params: { query: { direction } },
      })
      expect(result.current.data).toEqual(expected)
      expect(client.getQueryData(['friends', 'requests', direction])).toEqual(
        expected,
      )
    },
  )

  it('fails with the API status when the requests cannot be read', async () => {
    api.GET.mockResolvedValue(answer(403))
    const { result } = renderWithClient(() => useFriendRequests('incoming'))

    await waitFor(() => expect(result.current.isError).toBe(true))

    expect(result.current.error).toBeInstanceOf(ApiRequestError)
    expect(result.current.error).toMatchObject({ status: 403 })
  })
})
