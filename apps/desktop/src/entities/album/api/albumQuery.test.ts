import { QueryClient } from '@tanstack/react-query'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ApiError } from '@/shared/api/ApiError'
import { albumQuery } from './albumQuery'

afterEach(() => vi.restoreAllMocks())

const album = { id: 'a/1', title: 'Night Drive', artistId: 'ar1' }

/** Answers every request with the given JSON body. */
const stubBody = (body: unknown) =>
  vi
    .spyOn(globalThis, 'fetch')
    .mockImplementation(async () => new Response(JSON.stringify(body), { status: 200 }))

const fetchAlbum = (id: string) =>
  new QueryClient({ defaultOptions: { queries: { retry: false } } }).fetchQuery(albumQuery(id))

describe('albumQuery', () => {
  it('asks for the album by its encoded id', async () => {
    const fetchSpy = stubBody(album)
    await fetchAlbum('a/1')
    expect(fetchSpy).toHaveBeenCalledWith(
      '/api/v1/albums/a%2F1',
      expect.objectContaining({ method: 'GET' }),
    )
  })

  it('resolves to the validated album', async () => {
    stubBody(album)
    await expect(fetchAlbum('a/1')).resolves.toEqual(album)
  })

  it('turns a null answer into a not-found error', async () => {
    stubBody(null)
    const error = await fetchAlbum('missing').catch((caught: unknown) => caught)
    expect(error).toBeInstanceOf(ApiError)
    expect(error).toMatchObject({ status: 404 })
  })

  it('keys the cache by album id', () => {
    expect(albumQuery('a1').queryKey).toEqual(['albums', 'by-id', 'a1'])
  })
})
