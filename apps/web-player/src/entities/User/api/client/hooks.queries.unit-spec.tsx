import { waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock(
  '@shared/api/client',
  async () => (await import('./hooks.fixtures')).apiClientMock,
)

import { ApiRequestError } from '@shared/api/errors'
import {
  getAllFollowedUsers,
  useFollowedUsers,
  useUserByUsername,
  useUsers,
} from './hooks'
import {
  answer,
  api,
  followedPage,
  followedRow,
  publicUser,
  renderWithClient,
  userRow,
} from './hooks.fixtures'

beforeEach(() => {
  vi.clearAllMocks()
  api.GET.mockReset()
})

afterEach(() => {
  vi.restoreAllMocks()
})

describe('useUsers', () => {
  it('searches by username on the first page of ten and drops private fields', async () => {
    api.GET.mockResolvedValue({ data: [userRow('u1')], error: undefined })
    const { result } = renderWithClient(() => useUsers({ username: 'li' }))

    await waitFor(() => expect(result.current.isSuccess).toBe(true))

    expect(api.GET).toHaveBeenCalledWith('/api/v1/users', {
      params: { query: { limit: 10, page: 1, username: 'li' } },
    })
    expect(result.current.data).toEqual([publicUser('u1')])
  })

  it('passes the requested page and size', async () => {
    api.GET.mockResolvedValue({ data: [], error: undefined })
    const { result } = renderWithClient(() =>
      useUsers({ limit: 5, page: 3, username: 'li' }),
    )

    await waitFor(() => expect(result.current.isSuccess).toBe(true))

    expect(api.GET).toHaveBeenCalledWith('/api/v1/users', {
      params: { query: { limit: 5, page: 3, username: 'li' } },
    })
  })

  it.each(['', '   '])('does not search for the blank username %j', (name) => {
    const { result } = renderWithClient(() => useUsers({ username: name }))

    expect(result.current.fetchStatus).toBe('idle')
    expect(api.GET).not.toHaveBeenCalled()
  })
})

describe('useUserByUsername', () => {
  it('loads the public profile into the by-username cache', async () => {
    api.GET.mockResolvedValue(answer(200, userRow('u1')))
    const { client, result } = renderWithClient(() =>
      useUserByUsername('user-u1'),
    )

    await waitFor(() => expect(result.current.isSuccess).toBe(true))

    expect(api.GET).toHaveBeenCalledWith('/api/v1/users/username/{username}', {
      params: { path: { username: 'user-u1' } },
    })
    expect(result.current.data).toEqual(publicUser('u1'))
    expect(client.getQueryData(['users', 'by-username', 'user-u1'])).toEqual(
      publicUser('u1'),
    )
  })

  it('fails with the API status when the person is missing', async () => {
    api.GET.mockResolvedValue(answer(404))
    const { result } = renderWithClient(() => useUserByUsername('ghost'))

    await waitFor(() => expect(result.current.isError).toBe(true))

    expect(result.current.error).toBeInstanceOf(ApiRequestError)
    expect(result.current.error).toMatchObject({ status: 404 })
  })

  it('does not ask the API without a username', () => {
    const { result } = renderWithClient(() => useUserByUsername(''))

    expect(result.current.fetchStatus).toBe('idle')
    expect(api.GET).not.toHaveBeenCalled()
  })
})

describe('getAllFollowedUsers', () => {
  it('reads every page of followed people, 100 at a time', async () => {
    api.GET.mockImplementation(
      async (_path: string, init: { params: { query: { page: number } } }) =>
        answer(
          200,
          followedPage(
            [`f${init.params.query.page}`],
            init.params.query.page,
            101,
          ),
        ),
    )

    await expect(getAllFollowedUsers()).resolves.toEqual([
      followedRow('f1'),
      followedRow('f2'),
    ])
    expect(api.GET).toHaveBeenCalledWith('/api/v1/users/me/following', {
      params: { query: { limit: 100, page: 1 } },
    })
    expect(api.GET).toHaveBeenCalledWith('/api/v1/users/me/following', {
      params: { query: { limit: 100, page: 2 } },
    })
  })

  it('fails with the API status when the list cannot be read', async () => {
    api.GET.mockResolvedValue(answer(500))

    await expect(getAllFollowedUsers()).rejects.toMatchObject({ status: 500 })
  })
})

describe('useFollowedUsers', () => {
  it('loads followed people by default and keeps them fresh for minutes', async () => {
    api.GET.mockResolvedValue(answer(200, followedPage(['f1'], 1, 1)))
    const now = Date.now()
    const { client, result } = renderWithClient(() => useFollowedUsers())

    await waitFor(() => expect(result.current.isSuccess).toBe(true))
    expect(client.getQueryData(['users', 'following'])).toEqual([
      followedRow('f1'),
    ])

    vi.spyOn(Date, 'now').mockReturnValue(now + 60_000)
    renderWithClient(() => useFollowedUsers(), client)
    await new Promise((resolve) => setTimeout(resolve, 0))

    expect(api.GET).toHaveBeenCalledTimes(1)
  })

  it('does not ask the API while disabled', () => {
    const { result } = renderWithClient(() => useFollowedUsers(false))

    expect(result.current.fetchStatus).toBe('idle')
    expect(api.GET).not.toHaveBeenCalled()
  })
})
