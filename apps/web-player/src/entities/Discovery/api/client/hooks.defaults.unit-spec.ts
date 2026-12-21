import { waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const { GET } = vi.hoisted(() => ({ GET: vi.fn() }))

vi.mock('@/shared/api/client', () => ({ clientFetchClient: { GET } }))

import { useCategoryPlaylists } from './hooks'
import { okResponse, payloads, renderWithClient } from './hooks.fixtures'

describe('useCategoryPlaylists', () => {
  beforeEach(() => {
    GET.mockReset()
    GET.mockResolvedValue(okResponse(payloads.playlists))
  })

  it('waits for a category before asking the API', () => {
    const { result } = renderWithClient(() => useCategoryPlaylists(''))

    expect(result.current.fetchStatus).toBe('idle')
    expect(GET).not.toHaveBeenCalled()
  })

  it('asks for the first page of twenty by default', async () => {
    const { result } = renderWithClient(() => useCategoryPlaylists('a'))

    await waitFor(() => expect(result.current.isSuccess).toBe(true))

    expect(GET).toHaveBeenCalledWith(
      '/api/v1/browse/categories/{slug}/playlists',
      { params: { path: { slug: 'a' }, query: { limit: 20, page: 1 } } },
    )
  })
})
