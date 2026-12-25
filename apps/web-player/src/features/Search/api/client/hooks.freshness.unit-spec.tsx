import { renderHook, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const GET = vi.hoisted(() => vi.fn())

vi.mock('@shared/api/client', () => ({ clientFetchClient: { GET } }))

import { useSearch, useSearchHistory } from './hooks'
import {
  createClient,
  historyBody,
  searchBody,
  wrapperFor,
} from './hooks.fixtures'

const answer = (status: number, data: unknown) =>
  GET.mockResolvedValue({ data, response: new Response(null, { status }) })

describe('search freshness', () => {
  beforeEach(() => {
    GET.mockReset()
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date('2026-12-21T10:00:00.000Z'))
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  /** Mounts the hook again after `elapsedMs` and reports how many requests were made. */
  const remountAfter = async (
    useHook: () => { isFetching: boolean; isSuccess: boolean },
    elapsedMs: number,
  ) => {
    const client = createClient()
    const first = renderHook(useHook, { wrapper: wrapperFor(client) })
    await waitFor(() => expect(first.result.current.isSuccess).toBe(true))
    first.unmount()

    vi.setSystemTime(Date.now() + elapsedMs)
    const second = renderHook(useHook, { wrapper: wrapperFor(client) })
    await waitFor(() => expect(second.result.current.isFetching).toBe(false))
    return GET.mock.calls.length
  }

  it.each([
    [20_000, 1],
    [31_000, 2],
  ])(
    'reuses search results %i ms old: %i request(s)',
    async (elapsed, calls) => {
      answer(200, searchBody)
      await expect(
        remountAfter(() => useSearch({ query: 'neon' }), elapsed),
      ).resolves.toBe(calls)
    },
  )

  it.each([
    [50_000, 1],
    [61_000, 2],
  ])(
    'reuses search history %i ms old: %i request(s)',
    async (elapsed, calls) => {
      answer(200, historyBody)
      await expect(
        remountAfter(() => useSearchHistory(), elapsed),
      ).resolves.toBe(calls)
    },
  )
})
