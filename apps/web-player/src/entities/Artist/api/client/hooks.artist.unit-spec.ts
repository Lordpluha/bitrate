import { waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const api = vi.hoisted(() => ({ GET: vi.fn() }))

vi.mock('@shared/api/client', () => ({
  clientFetchClient: api,
  useMutation: vi.fn(),
}))

import { useArtist, useArtistByUsername, useRelatedArtists } from './hooks'
import { answer, artistRow, renderWithClient } from './hooks.fixtures'

beforeEach(() => {
  api.GET.mockReset()
})

describe('useArtist', () => {
  afterEach(() => {
    vi.useRealTimers()
  })

  it('loads the artist by id and caches it under that id', async () => {
    api.GET.mockResolvedValue(answer(200, artistRow('ar1')))
    const { client, result } = renderWithClient(() => useArtist('ar1'))

    await waitFor(() => expect(result.current.isSuccess).toBe(true))

    expect(result.current.data).toEqual(artistRow('ar1'))
    expect(api.GET).toHaveBeenCalledWith('/api/v1/artists/{id}', {
      params: { path: { id: 'ar1' } },
    })
    expect(client.getQueryData(['artists', 'detail', 'ar1'])).toEqual(
      artistRow('ar1'),
    )
  })

  it('waits for an id before asking the API', () => {
    const { result } = renderWithClient(() => useArtist())

    expect(result.current.fetchStatus).toBe('idle')
    expect(api.GET).not.toHaveBeenCalled()
  })

  it('fails with the API status when the artist cannot be read', async () => {
    api.GET.mockResolvedValue(answer(404))
    const { result } = renderWithClient(() => useArtist('ar1'))

    await waitFor(() => expect(result.current.isError).toBe(true))

    expect(result.current.error).toMatchObject({ status: 404 })
  })

  it('reuses a loaded artist for a few minutes without asking again', async () => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date('2026-12-01T00:00:00.000Z'))
    api.GET.mockResolvedValue(answer(200, artistRow('ar1')))
    const first = renderWithClient(() => useArtist('ar1'))
    await waitFor(() => expect(first.result.current.isSuccess).toBe(true))

    vi.setSystemTime(new Date('2026-12-01T00:04:00.000Z'))
    const second = renderWithClient(() => useArtist('ar1'), first.client)

    expect(second.result.current.data).toEqual(artistRow('ar1'))
    expect(second.result.current.fetchStatus).toBe('idle')
    expect(api.GET).toHaveBeenCalledTimes(1)
  })
})

describe('useArtistByUsername', () => {
  it('loads the artist and fills the by-id cache too', async () => {
    api.GET.mockResolvedValue(answer(200, artistRow('ar1')))
    const { client, result } = renderWithClient(() =>
      useArtistByUsername('user-ar1'),
    )

    await waitFor(() => expect(result.current.isSuccess).toBe(true))

    expect(result.current.data).toEqual(artistRow('ar1'))
    expect(api.GET).toHaveBeenCalledWith(
      '/api/v1/artists/username/{username}',
      { params: { path: { username: 'user-ar1' } } },
    )
    expect(client.getQueryData(['artists', 'detail', 'ar1'])).toEqual(
      artistRow('ar1'),
    )
  })

  it('waits for a username before asking the API', () => {
    const { result } = renderWithClient(() => useArtistByUsername(''))

    expect(result.current.fetchStatus).toBe('idle')
    expect(api.GET).not.toHaveBeenCalled()
  })

  it('fails with the API status when there is no such artist', async () => {
    api.GET.mockResolvedValue(answer(404))
    const { client, result } = renderWithClient(() =>
      useArtistByUsername('nobody'),
    )

    await waitFor(() => expect(result.current.isError).toBe(true))

    expect(result.current.error).toMatchObject({ status: 404 })
    expect(
      client.getQueryCache().findAll({ queryKey: ['artists', 'detail'] }),
    ).toHaveLength(0)
  })
})

describe('useRelatedArtists', () => {
  it("loads the artist's related artists from a wrapped list", async () => {
    api.GET.mockResolvedValue(answer(200, { data: [artistRow('ar2')] }))
    const { client, result } = renderWithClient(() => useRelatedArtists('ar1'))

    await waitFor(() => expect(result.current.isSuccess).toBe(true))

    expect(result.current.data).toEqual([artistRow('ar2')])
    expect(api.GET).toHaveBeenCalledWith(
      '/api/v1/recommendations/related-artists/{artistId}',
      { params: { path: { artistId: 'ar1' } } },
    )
    expect(client.getQueryData(['artists', 'related', 'ar1'])).toEqual([
      artistRow('ar2'),
    ])
  })

  it('waits for an id before asking the API', () => {
    const { result } = renderWithClient(() => useRelatedArtists())

    expect(result.current.fetchStatus).toBe('idle')
    expect(api.GET).not.toHaveBeenCalled()
  })

  it('fails with the API status when the list cannot be read', async () => {
    api.GET.mockResolvedValue(answer(500))
    const { result } = renderWithClient(() => useRelatedArtists('ar1'))

    await waitFor(() => expect(result.current.isError).toBe(true))

    expect(result.current.error).toMatchObject({ status: 500 })
  })
})
