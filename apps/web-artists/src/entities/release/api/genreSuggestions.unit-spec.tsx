import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { renderHook, waitFor } from '@testing-library/react'
import type { ReactNode } from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { useGenreSuggestions } from './genreSuggestions'

const get = vi.hoisted(() => vi.fn())
vi.mock('@shared/api/fetchClient', () => ({ clientFetchClient: { GET: get } }))

const suggestions = [
  {
    genre: {
      id: '6f1c2d3e-4b5a-4c6d-8e7f-9a0b1c2d3e4f',
      slug: 'house',
      name: 'House',
    },
    source: 'FILE_TAG',
  },
]

function mount() {
  const client = new QueryClient({
    defaultOptions: { queries: { retryDelay: 0 } },
  })
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  )
  const hook = renderHook(() => useGenreSuggestions('release-1', 'track-1'), {
    wrapper,
  })
  return { client, hook }
}

describe('useGenreSuggestions', () => {
  beforeEach(() => get.mockReset())

  it('reads the suggestions of this recording', async () => {
    get.mockResolvedValue({ response: { ok: true }, data: suggestions })
    const { client, hook } = mount()
    await waitFor(() => expect(hook.result.current.isSuccess).toBe(true))
    expect(hook.result.current.data).toEqual(suggestions)
    expect(
      client.getQueryData(['genre-suggestions', 'release-1', 'track-1']),
    ).toEqual(suggestions)
    expect(get).toHaveBeenCalledWith(
      '/api/v1/artists/me/releases/{id}/tracks/{trackId}/genre-suggestions',
      {
        params: { path: { id: 'release-1', trackId: 'track-1' } },
        signal: expect.any(AbortSignal),
      },
    )
  })

  it.each([
    ['the response is not ok', { ok: false }, suggestions],
    ['the body has no genre', { ok: true }, [{ source: 'FILE_TAG' }]],
    [
      'the source is unknown',
      { ok: true },
      [{ ...suggestions[0], source: 'GUESS' }],
    ],
  ])('fails without retrying when %s', async (_label, response, data) => {
    get.mockResolvedValue({ response, data })
    const { hook } = mount()
    await waitFor(() => expect(hook.result.current.isError).toBe(true))
    expect(hook.result.current.error?.message).toBe(
      'Genre suggestions unavailable',
    )
    expect(get).toHaveBeenCalledTimes(1)
  })
})
