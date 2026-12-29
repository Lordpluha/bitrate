import { waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import {
  type CatalogueProps,
  renderCatalogue,
  trackPage,
} from './catalogue.fixture'

const get = vi.hoisted(() => vi.fn())
vi.mock('@shared/api/fetchClient', () => ({ clientFetchClient: { GET: get } }))

const tracks: CatalogueProps = {
  artistId: 'artist-1',
  tab: 'tracks',
  search: {},
}

describe('useMusicCatalogue on the tracks tab', () => {
  beforeEach(() => {
    get.mockReset()
  })

  it('asks for the first page sorted by update when the search sets neither', async () => {
    get.mockResolvedValue({ data: trackPage(1), error: undefined })
    const hook = renderCatalogue(tracks)
    await waitFor(() => expect(hook.result.current.isSuccess).toBe(true))
    expect(hook.result.current.data).toEqual(trackPage(1))
    expect(get).toHaveBeenCalledWith('/api/v1/artists/me/music/tracks', {
      params: {
        query: {
          page: 1,
          limit: 6,
          search: undefined,
          sort: 'updated',
          status: undefined,
          type: undefined,
        },
      },
      signal: expect.any(AbortSignal),
    })
  })

  it('passes the page, text, sort and known filters of the search', async () => {
    get.mockResolvedValue({ data: trackPage(3), error: undefined })
    const search = {
      page: 3,
      q: 'wind',
      sort: 'title',
      status: 'READY',
      type: 'LIVE',
    } as const
    const hook = renderCatalogue({ ...tracks, search })
    await waitFor(() => expect(hook.result.current.isSuccess).toBe(true))
    const [, options] = get.mock.calls[0]
    expect(options.params.query).toEqual({
      page: 3,
      limit: 6,
      search: 'wind',
      sort: 'title',
      status: 'READY',
      type: 'LIVE',
    })
  })

  it('drops filters that are not track statuses or versions', async () => {
    get.mockResolvedValue({ data: trackPage(1), error: undefined })
    const search = { status: 'RELEASED', type: 'EP' }
    const hook = renderCatalogue({ ...tracks, search })
    await waitFor(() => expect(hook.result.current.isSuccess).toBe(true))
    const [, options] = get.mock.calls[0]
    expect(options.params.query.status).toBeUndefined()
    expect(options.params.query.type).toBeUndefined()
  })

  it.each([
    [
      'the API answers an error',
      { data: trackPage(1), error: { message: 'boom' } },
    ],
    [
      'the body does not match',
      { data: { ...trackPage(1), page: 0 }, error: undefined },
    ],
  ])('fails with the tracks message when %s', async (_case, response) => {
    get.mockResolvedValue(response)
    const hook = renderCatalogue(tracks)
    await waitFor(() => expect(hook.result.current.isError).toBe(true))
    expect(hook.result.current.error?.message).toBe('music.error.tracks')
  })

  it('does not load without an artist', () => {
    renderCatalogue({ ...tracks, artistId: undefined })
    expect(get).not.toHaveBeenCalled()
  })

  it('keeps the previous page on screen while the next page of the tab loads', async () => {
    get.mockResolvedValueOnce({ data: trackPage(1), error: undefined })
    const hook = renderCatalogue(tracks)
    await waitFor(() => expect(hook.result.current.isSuccess).toBe(true))
    get.mockReturnValue(new Promise(() => {}))
    hook.rerender({ ...tracks, search: { page: 2 } })
    await waitFor(() => expect(get).toHaveBeenCalledTimes(2))
    expect(hook.result.current.isPlaceholderData).toBe(true)
    expect(hook.result.current.data).toEqual(trackPage(1))
  })

  it('shows no stale tracks after switching to the releases tab', async () => {
    get.mockResolvedValueOnce({ data: trackPage(1), error: undefined })
    const hook = renderCatalogue(tracks)
    await waitFor(() => expect(hook.result.current.isSuccess).toBe(true))
    get.mockReturnValue(new Promise(() => {}))
    hook.rerender({ ...tracks, tab: 'releases' })
    await waitFor(() => expect(get).toHaveBeenCalledTimes(2))
    expect(get.mock.calls[1][0]).toBe('/api/v1/artists/me/music/releases')
    expect(hook.result.current.isPlaceholderData).toBe(false)
    expect(hook.result.current.data).toBeUndefined()
  })
})
