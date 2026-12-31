import { waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const api = vi.hoisted(() => ({ DELETE: vi.fn(), GET: vi.fn(), POST: vi.fn() }))

vi.mock('@shared/api/client', () => ({ clientFetchClient: api }))

import { ApiRequestError } from '@shared/api/errors'
import { useListeningHistory } from './hooks'
import { answer, historyEntry, renderWithClient } from './hooks.fixtures'

beforeEach(() => {
  vi.clearAllMocks()
})

describe('useListeningHistory', () => {
  it('loads the first page of twenty entries by default', async () => {
    api.GET.mockResolvedValue(answer(200, [historyEntry]))
    const { client, result } = renderWithClient(() => useListeningHistory())

    await waitFor(() => expect(result.current.isSuccess).toBe(true))

    expect(api.GET).toHaveBeenCalledWith('/api/v1/history', {
      params: { query: { limit: 20, page: 1 } },
    })
    expect(result.current.data).toEqual([historyEntry])
    expect(
      client.getQueryData(['history', 'list', { limit: 20, page: 1 }]),
    ).toEqual([historyEntry])
  })

  it('requests and caches the page and size it was given', async () => {
    api.GET.mockResolvedValue(
      answer(200, { data: [historyEntry], limit: 5, page: 3, total: 11 }),
    )
    const { client, result } = renderWithClient(() =>
      useListeningHistory({ limit: 5, page: 3 }),
    )

    await waitFor(() => expect(result.current.isSuccess).toBe(true))

    expect(api.GET).toHaveBeenCalledWith('/api/v1/history', {
      params: { query: { limit: 5, page: 3 } },
    })
    expect(
      client.getQueryData(['history', 'list', { limit: 5, page: 3 }]),
    ).toEqual([historyEntry])
  })

  it('fails with the API status when the history cannot be read', async () => {
    api.GET.mockResolvedValue(answer(503, [historyEntry]))
    const { result } = renderWithClient(() => useListeningHistory())

    await waitFor(() => expect(result.current.isError).toBe(true))

    expect(result.current.error).toBeInstanceOf(ApiRequestError)
    expect(result.current.error).toMatchObject({ status: 503 })
  })
})
