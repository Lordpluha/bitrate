import { renderHook, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const GET = vi.hoisted(() => vi.fn())

vi.mock('@shared/api/client', () => ({ clientFetchClient: { GET } }))

import { apiQueryKeys } from '@shared/api/queryKeys'
import { useSearch, useSearchHistory } from './hooks'
import {
  createClient,
  historyBody,
  searchBody,
  wrapperFor,
} from './hooks.fixtures'

const answer = (status: number, data: unknown) =>
  GET.mockResolvedValue({ data, response: new Response(null, { status }) })

describe('useSearch', () => {
  beforeEach(() => {
    GET.mockReset()
  })

  it('searches every type by default and caches the normalized results', async () => {
    answer(200, searchBody)
    const client = createClient()
    const { result } = renderHook(() => useSearch({ query: 'neon' }), {
      wrapper: wrapperFor(client),
    })

    await waitFor(() => expect(result.current.isSuccess).toBe(true))

    const types = ['tracks', 'artists', 'albums', 'playlists']
    expect(GET).toHaveBeenCalledWith('/api/v1/search', {
      params: { query: { limit: 10, q: 'neon', types } },
    })
    expect(result.current.data?.tracks[0]).toMatchObject({
      artistName: 'Mira Sol',
      id: 't1',
    })
    expect(
      client.getQueryData(
        apiQueryKeys.search.results({ limit: 10, query: 'neon', types }),
      ),
    ).toEqual(result.current.data)
  })

  it('fails when the API refuses the search', async () => {
    answer(500, undefined)
    const { result } = renderHook(() => useSearch({ query: 'neon' }), {
      wrapper: wrapperFor(createClient()),
    })

    await waitFor(() => expect(result.current.isError).toBe(true))
    expect(result.current.error?.message).toBe('Failed to search')
  })

  it.each(['', '   '])('does not search for the blank query %j', (query) => {
    const { result } = renderHook(() => useSearch({ query }), {
      wrapper: wrapperFor(createClient()),
    })

    expect(result.current.fetchStatus).toBe('idle')
    expect(GET).not.toHaveBeenCalled()
  })
})

describe('useSearchHistory', () => {
  beforeEach(() => {
    GET.mockReset()
  })

  it('loads the first page of ten by default', async () => {
    answer(200, historyBody)
    const client = createClient()
    const { result } = renderHook(() => useSearchHistory(), {
      wrapper: wrapperFor(client),
    })

    await waitFor(() => expect(result.current.isSuccess).toBe(true))

    expect(GET).toHaveBeenCalledWith('/api/v1/search/history', {
      params: { query: { limit: 10, page: 1 } },
    })
    expect(result.current.data).toEqual(historyBody)
    expect(client.getQueryData(apiQueryKeys.search.history(1, 10))).toEqual(
      historyBody,
    )
  })

  it('fails when the API refuses the history', async () => {
    answer(401, undefined)
    const { result } = renderHook(() => useSearchHistory(2, 5), {
      wrapper: wrapperFor(createClient()),
    })

    await waitFor(() => expect(result.current.isError).toBe(true))
    expect(result.current.error?.message).toBe('Failed to load search history')
  })

  it('stays idle while disabled', () => {
    renderHook(() => useSearchHistory(1, 10, false), {
      wrapper: wrapperFor(createClient()),
    })

    expect(GET).not.toHaveBeenCalled()
  })
})
