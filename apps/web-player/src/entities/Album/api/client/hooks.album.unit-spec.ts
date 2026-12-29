import type { useMutation as useTanstackMutation } from '@tanstack/react-query'
import { act, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

type LikeInit = { params: { path: { id: string } } }
type LikeOptions = Omit<
  Parameters<typeof useTanstackMutation<unknown, Error, LikeInit>>[0],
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
      options: LikeOptions,
    ) =>
      useMutation({
        ...options,
        mutationFn: async (init: LikeInit) => {
          const call = method === 'post' ? api.POST : api.DELETE
          const { data, error } = await call(path, init)
          if (error) throw error
          return data
        },
      }),
  }
})

import { useAlbum, useLikeAlbum, useUnlikeAlbum } from './hooks'
import { albumRow, failedResponse, renderWithClient } from './hooks.fixtures'

const ok = { data: undefined, error: undefined }
const like = { params: { path: { id: 'al1' } } }

describe('useAlbum', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('loads the album by its id', async () => {
    api.GET.mockResolvedValue({
      data: albumRow('al1'),
      response: new Response(null, { status: 200 }),
    })
    const { result } = renderWithClient(() => useAlbum('al1'))

    await waitFor(() => expect(result.current.isSuccess).toBe(true))

    expect(result.current.data).toEqual(albumRow('al1'))
    expect(api.GET).toHaveBeenCalledWith('/api/v1/albums/{id}', {
      params: { path: { id: 'al1' } },
    })
  })

  it('waits for an id before asking the API', () => {
    const { result } = renderWithClient(() => useAlbum())

    expect(result.current.fetchStatus).toBe('idle')
    expect(api.GET).not.toHaveBeenCalled()
  })

  it('fails with the API status when the album cannot be read', async () => {
    api.GET.mockResolvedValue(failedResponse(404))
    const { result } = renderWithClient(() => useAlbum('al1'))

    await waitFor(() => expect(result.current.isError).toBe(true))

    expect(result.current.error).toMatchObject({ status: 404 })
  })
})

type LikeCase = {
  hook: () => { mutateAsync: (init: LikeInit) => Promise<unknown> }
  method: 'DELETE' | 'POST'
  name: string
}

const likeCases: LikeCase[] = [
  { hook: useLikeAlbum, method: 'POST', name: 'useLikeAlbum' },
  { hook: useUnlikeAlbum, method: 'DELETE', name: 'useUnlikeAlbum' },
]

describe.each(likeCases)('$name', ({ hook, method }) => {
  beforeEach(() => {
    vi.clearAllMocks()
    api[method].mockResolvedValue(ok)
  })

  it('calls the album like endpoint', async () => {
    const { result } = renderWithClient(hook)

    await act(() => result.current.mutateAsync(like))

    expect(api[method]).toHaveBeenCalledWith('/api/v1/albums/{id}/like', like)
  })

  it('refreshes every album list and the changed album', async () => {
    const { client, result } = renderWithClient(hook)
    const invalidate = vi.spyOn(client, 'invalidateQueries')

    await act(() => result.current.mutateAsync(like))

    expect(invalidate).toHaveBeenCalledWith({ queryKey: ['albums'] })
    expect(invalidate).toHaveBeenCalledWith({
      queryKey: ['albums', 'detail', 'al1'],
    })
  })

  it('gives the error toast a library message', async () => {
    api[method].mockResolvedValue({ data: undefined, error: new Error('no') })
    const { client, result } = renderWithClient(hook)

    await act(() => result.current.mutateAsync(like).catch(() => undefined))

    const [mutation] = client.getMutationCache().getAll()
    expect(mutation?.options.meta).toEqual({
      errorMessage: 'Could not update your library',
    })
  })
})
