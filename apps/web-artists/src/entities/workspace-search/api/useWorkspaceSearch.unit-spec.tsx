import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, renderHook, waitFor } from '@testing-library/react'
import type { ReactNode } from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { useWorkspaceSearch } from './useWorkspaceSearch'

const get = vi.hoisted(() => vi.fn())
vi.mock('@shared/api/fetchClient', () => ({ clientFetchClient: { GET: get } }))

const artistId = 'artist-1'
const found = {
  releases: [
    {
      id: '019a0000-0000-7000-8000-000000000401',
      title: 'Night Signal',
      type: 'SINGLE',
      status: 'DRAFT',
    },
  ],
  tracks: [],
}

const answer = (status: number, data: unknown) => ({
  response: new Response(null, { status }),
  data,
})

function mount(query: string) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false, gcTime: Infinity } },
  })
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  )
  return {
    client,
    ...renderHook(() => useWorkspaceSearch(artistId, query), { wrapper }),
  }
}

async function failure() {
  const { result } = mount('night')
  await waitFor(() => expect(result.current.isError).toBe(true))
  return result.current.error?.message
}

beforeEach(() => {
  get.mockReset()
})

describe('useWorkspaceSearch', () => {
  it('searches the trimmed query and caches the matches in the artist scope', async () => {
    get.mockResolvedValue(answer(200, found))
    const { client, result } = mount('  ni  ')

    await waitFor(() => expect(result.current.isSuccess).toBe(true))
    expect(result.current.data).toEqual(found)
    expect(get).toHaveBeenCalledWith('/api/v1/artists/me/search', {
      params: { query: { q: 'ni' } },
      signal: expect.any(AbortSignal),
    })
    expect(client.getQueryData(['releases', artistId, 'search', 'ni'])).toEqual(
      found,
    )
  })

  it.each(['', 'n', '  n  '])(
    'does not search for %j, which is shorter than two characters',
    async (query) => {
      get.mockResolvedValue(answer(200, found))
      const { result } = mount(query)
      await act(() => Promise.resolve())
      expect(result.current.fetchStatus).toBe('idle')
      expect(get).not.toHaveBeenCalled()
    },
  )

  it('reports a failed response even with a valid body', async () => {
    get.mockResolvedValue(answer(500, found))
    expect(await failure()).toBe('music.search.unavailable')
  })

  it('reports a body that does not match the contract', async () => {
    get.mockResolvedValue(answer(200, { releases: 'none', tracks: [] }))
    expect(await failure()).toBe('music.search.unavailable')
  })
})
