import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { renderHook, waitFor } from '@testing-library/react'
import type { PropsWithChildren } from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const get = vi.hoisted(() => vi.fn())

vi.mock('@/entities/Recommendation/api/client/getRecommendedTracks', () => ({
  getRecommendedTracks: get,
}))

import { useSimilarTracks } from './useSimilarTracks'

const wrapper = ({ children }: PropsWithChildren) => (
  <QueryClientProvider client={new QueryClient()}>
    {children}
  </QueryClientProvider>
)

describe('useSimilarTracks', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    get.mockResolvedValue([])
  })

  it('asks for ten tracks like the one playing', async () => {
    const { result } = renderHook(() => useSimilarTracks({ trackId: 't1' }), {
      wrapper,
    })

    await waitFor(() => expect(result.current.isSuccess).toBe(true))
    expect(get).toHaveBeenCalledWith({
      kind: 'similar',
      limit: 10,
      trackId: 't1',
    })
  })

  it('asks nothing while no track plays', () => {
    renderHook(() => useSimilarTracks({ trackId: null }), { wrapper })

    expect(get).not.toHaveBeenCalled()
  })
})
