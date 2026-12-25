import { waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { renderCounts } from './catalogue.fixture'

const get = vi.hoisted(() => vi.fn())
vi.mock('@shared/api/fetchClient', () => ({ clientFetchClient: { GET: get } }))

const counts = { tracks: 4, releases: 2 }

describe('useMusicCounts', () => {
  beforeEach(() => {
    get.mockReset()
  })

  it('reads the catalogue counts of the artist', async () => {
    get.mockResolvedValue({ data: counts, error: undefined })
    const hook = renderCounts('artist-1')
    await waitFor(() => expect(hook.result.current.isSuccess).toBe(true))
    expect(hook.result.current.data).toEqual(counts)
    expect(get).toHaveBeenCalledWith('/api/v1/artists/me/music/counts', {
      signal: expect.any(AbortSignal),
    })
  })

  it.each([
    ['the API answers an error', { data: counts, error: { message: 'boom' } }],
    [
      'the body does not match',
      { data: { tracks: -1, releases: 2 }, error: undefined },
    ],
  ])('fails with the counts message when %s', async (_case, response) => {
    get.mockResolvedValue(response)
    const hook = renderCounts('artist-1')
    await waitFor(() => expect(hook.result.current.isError).toBe(true))
    expect(hook.result.current.error?.message).toBe('music.error.counts')
  })

  it('does not load without an artist', () => {
    renderCounts(undefined)
    expect(get).not.toHaveBeenCalled()
  })

  it('loads again for another artist', async () => {
    get.mockResolvedValue({ data: counts, error: undefined })
    const hook = renderCounts('artist-1')
    await waitFor(() => expect(hook.result.current.isSuccess).toBe(true))
    hook.rerender({ id: 'artist-2' })
    await waitFor(() => expect(get).toHaveBeenCalledTimes(2))
  })
})
