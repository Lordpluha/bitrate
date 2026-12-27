import type { useMutation as useTanstackMutation } from '@tanstack/react-query'
import { act, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

type FollowInit = { params: { path: { id: string } } }
type FollowOptions = Omit<
  Parameters<typeof useTanstackMutation<unknown, Error, FollowInit>>[0],
  'mutationFn'
>

const api = vi.hoisted(() => ({
  DELETE: vi.fn(),
  GET: vi.fn(),
  POST: vi.fn(),
}))

/** Stands in for openapi-react-query: calls the fetch client and throws its error. */
vi.mock('@shared/api/client', async () => {
  const { useMutation } = await import('@tanstack/react-query')
  return {
    clientFetchClient: api,
    useMutation: (
      method: 'delete' | 'post',
      path: string,
      options: FollowOptions,
    ) =>
      useMutation({
        ...options,
        mutationFn: async (init: FollowInit) => {
          const call = method === 'post' ? api.POST : api.DELETE
          const { data, error } = await call(path, init)
          if (error) throw error
          return data
        },
      }),
  }
})

import {
  getAllFollowedArtists,
  useFollowArtist,
  useFollowedArtists,
  useUnfollowArtist,
} from './hooks'
import { answer, artistRow, renderWithClient } from './hooks.fixtures'

const page = (ids: string[], pageNumber: number, total: number) =>
  answer(200, { data: ids.map(artistRow), limit: 100, page: pageNumber, total })

beforeEach(() => {
  vi.clearAllMocks()
  api.GET.mockReset()
})

describe('getAllFollowedArtists', () => {
  it('reads every page of followed artists, 100 at a time', async () => {
    api.GET.mockImplementation(
      async (_path: string, init: { params: { query: { page: number } } }) =>
        init.params.query.page === 1
          ? page(['ar1'], 1, 101)
          : page(['ar2'], 2, 101),
    )

    const artists = await getAllFollowedArtists()

    expect(artists).toEqual([artistRow('ar1'), artistRow('ar2')])
    expect(api.GET).toHaveBeenCalledWith('/api/v1/users/me/following/artists', {
      params: { query: { limit: 100, page: 1 } },
    })
    expect(api.GET).toHaveBeenCalledWith('/api/v1/users/me/following/artists', {
      params: { query: { limit: 100, page: 2 } },
    })
  })

  it('returns an empty list when signed out', async () => {
    api.GET.mockResolvedValue(answer(401))

    await expect(getAllFollowedArtists()).resolves.toEqual([])
  })

  it('fails with the API status when the list cannot be read', async () => {
    api.GET.mockResolvedValue(answer(500))

    await expect(getAllFollowedArtists()).rejects.toMatchObject({
      status: 500,
    })
  })
})

describe('useFollowedArtists', () => {
  it('loads the followed artists into the following cache', async () => {
    api.GET.mockResolvedValue(page(['ar1'], 1, 1))
    const { client, result } = renderWithClient(() => useFollowedArtists())

    await waitFor(() => expect(result.current.isSuccess).toBe(true))

    expect(result.current.data).toEqual([artistRow('ar1')])
    expect(client.getQueryData(['artists', 'following'])).toEqual([
      artistRow('ar1'),
    ])
  })

  it('does not ask the API while disabled', () => {
    const { result } = renderWithClient(() => useFollowedArtists(false))

    expect(result.current.fetchStatus).toBe('idle')
    expect(api.GET).not.toHaveBeenCalled()
  })
})

const follow = { params: { path: { id: 'ar1' } } }

type FollowCase = {
  hook: () => { mutateAsync: (init: FollowInit) => Promise<unknown> }
  method: 'DELETE' | 'POST'
  name: string
}

const followCases: FollowCase[] = [
  { hook: useFollowArtist, method: 'POST', name: 'useFollowArtist' },
  { hook: useUnfollowArtist, method: 'DELETE', name: 'useUnfollowArtist' },
]

describe.each(followCases)('$name', ({ hook, method }) => {
  beforeEach(() => {
    api[method].mockResolvedValue({ data: undefined, error: undefined })
  })

  it('calls the artist follow endpoint', async () => {
    const { result } = renderWithClient(hook)

    await act(() => result.current.mutateAsync(follow))

    expect(api[method]).toHaveBeenCalledWith(
      '/api/v1/artists/{id}/follow',
      follow,
    )
  })

  it('refreshes the followed artists', async () => {
    const { client, result } = renderWithClient(hook)
    const invalidate = vi.spyOn(client, 'invalidateQueries')

    await act(() => result.current.mutateAsync(follow))

    expect(invalidate).toHaveBeenCalledWith({
      queryKey: ['artists', 'following'],
    })
  })

  it('gives the error toast a follow message', async () => {
    api[method].mockResolvedValue({ data: undefined, error: new Error('no') })
    const { client, result } = renderWithClient(hook)

    await act(() => result.current.mutateAsync(follow).catch(() => undefined))

    const [mutation] = client.getMutationCache().getAll()
    expect(mutation?.options.meta).toEqual({
      errorMessage: 'Could not update follow state',
    })
  })
})
