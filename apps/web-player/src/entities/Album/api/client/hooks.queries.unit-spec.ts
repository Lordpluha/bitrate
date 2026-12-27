import { waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const { GET } = vi.hoisted(() => ({ GET: vi.fn() }))

vi.mock('@shared/api/client', () => ({
  clientFetchClient: { GET },
  useMutation: vi.fn(),
}))

import { ApiRequestError } from '@shared/api/errors'
import { useArtistAlbums, useLikedAlbums } from './hooks'
import {
  albumPage,
  albumRow,
  failedResponse,
  renderWithClient,
} from './hooks.fixtures'

describe('useArtistAlbums', () => {
  beforeEach(() => {
    GET.mockReset()
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('loads every page of the artist albums', async () => {
    GET.mockImplementation(
      async (_path: string, init: { params: { query: { page: number } } }) =>
        albumPage({
          ids: [`al${init.params.query.page}`],
          page: init.params.query.page,
          total: 150,
        }),
    )
    const { result } = renderWithClient(() => useArtistAlbums('ar1'))

    await waitFor(() => expect(result.current.isSuccess).toBe(true))

    expect(result.current.data).toEqual([albumRow('al1'), albumRow('al2')])
    expect(GET).toHaveBeenCalledWith('/api/v1/albums', {
      params: { query: { artistId: 'ar1', limit: 100, page: 1 } },
    })
    expect(GET).toHaveBeenCalledWith('/api/v1/albums', {
      params: { query: { artistId: 'ar1', limit: 100, page: 2 } },
    })
  })

  it('waits for an artist before asking the API', () => {
    const { result } = renderWithClient(() => useArtistAlbums(''))

    expect(result.current.fetchStatus).toBe('idle')
    expect(GET).not.toHaveBeenCalled()
  })

  it('stays fresh for five minutes', async () => {
    GET.mockResolvedValue(albumPage({ ids: ['al1'], page: 1, total: 1 }))
    const { rerender, result } = renderWithClient(() => useArtistAlbums('ar1'))
    await waitFor(() => expect(result.current.isSuccess).toBe(true))

    const now = Date.now()
    vi.spyOn(Date, 'now').mockReturnValue(now + 4 * 60_000)
    rerender()

    expect(result.current.isStale).toBe(false)
  })

  it('fails when the API refuses the request', async () => {
    GET.mockResolvedValue(failedResponse(500))
    const { result } = renderWithClient(() => useArtistAlbums('ar1'))

    await waitFor(() => expect(result.current.isError).toBe(true))

    expect(result.current.error).toBeInstanceOf(ApiRequestError)
  })
})

describe('useLikedAlbums', () => {
  beforeEach(() => {
    GET.mockReset()
  })

  it('loads the saved albums by default', async () => {
    GET.mockResolvedValue(albumPage({ ids: ['al9'], page: 1, total: 1 }))
    const { result } = renderWithClient(() => useLikedAlbums())

    await waitFor(() => expect(result.current.isSuccess).toBe(true))

    expect(result.current.data).toEqual([albumRow('al9')])
    expect(GET).toHaveBeenCalledWith('/api/v1/albums/liked', {
      params: { query: { limit: 100, page: 1 } },
    })
  })

  it('asks nothing while disabled', () => {
    const { result } = renderWithClient(() => useLikedAlbums(false))

    expect(result.current.fetchStatus).toBe('idle')
    expect(GET).not.toHaveBeenCalled()
  })

  it('fails when the API refuses the request', async () => {
    GET.mockResolvedValue(failedResponse(401))
    const { result } = renderWithClient(() => useLikedAlbums())

    await waitFor(() => expect(result.current.isError).toBe(true))

    expect(result.current.error).toMatchObject({ status: 401 })
  })
})
