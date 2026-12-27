import { waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import {
  type CatalogueProps,
  releasePage,
  renderCatalogue,
} from './catalogue.fixture'

const get = vi.hoisted(() => vi.fn())
vi.mock('@shared/api/fetchClient', () => ({ clientFetchClient: { GET: get } }))

const releases: CatalogueProps = {
  artistId: 'artist-1',
  tab: 'releases',
  search: {},
}

describe('useMusicCatalogue on the releases tab', () => {
  beforeEach(() => {
    get.mockReset()
  })

  it('asks for the first page sorted by update when the search sets neither', async () => {
    get.mockResolvedValue({ data: releasePage(1), error: undefined })
    const hook = renderCatalogue(releases)
    await waitFor(() => expect(hook.result.current.isSuccess).toBe(true))
    expect(hook.result.current.data).toEqual(releasePage(1))
    expect(get).toHaveBeenCalledWith('/api/v1/artists/me/music/releases', {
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
    get.mockResolvedValue({ data: releasePage(2), error: undefined })
    const search = {
      page: 2,
      q: 'gold',
      sort: 'oldest',
      status: 'RELEASED',
      type: 'EP',
    } as const
    const hook = renderCatalogue({ ...releases, search })
    await waitFor(() => expect(hook.result.current.isSuccess).toBe(true))
    const [, options] = get.mock.calls[0]
    expect(options.params.query).toEqual({
      page: 2,
      limit: 6,
      search: 'gold',
      sort: 'oldest',
      status: 'RELEASED',
      type: 'EP',
    })
  })

  it('drops filters that are not release statuses or types', async () => {
    get.mockResolvedValue({ data: releasePage(1), error: undefined })
    const search = { status: 'PROCESSING', type: 'LIVE' }
    const hook = renderCatalogue({ ...releases, search })
    await waitFor(() => expect(hook.result.current.isSuccess).toBe(true))
    const [, options] = get.mock.calls[0]
    expect(options.params.query.status).toBeUndefined()
    expect(options.params.query.type).toBeUndefined()
  })

  it.each([
    [
      'the API answers an error',
      { data: releasePage(1), error: { message: 'boom' } },
    ],
    [
      'the body does not match',
      { data: { ...releasePage(1), total: -1 }, error: undefined },
    ],
  ])('fails with the releases message when %s', async (_case, response) => {
    get.mockResolvedValue(response)
    const hook = renderCatalogue(releases)
    await waitFor(() => expect(hook.result.current.isError).toBe(true))
    expect(hook.result.current.error?.message).toBe('music.error.releases')
  })
})
