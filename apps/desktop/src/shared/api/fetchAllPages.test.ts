import { describe, expect, it, vi } from 'vitest'
import { fetchAllPages } from './fetchAllPages'

describe('fetchAllPages', () => {
  it('collects pages until the total is reached', async () => {
    const fetchPage = vi.fn(async (page: number) => ({
      data: page < 3 ? [page * 2 - 1, page * 2] : [5],
      total: 5,
      page,
      limit: 2,
    }))
    expect(await fetchAllPages(fetchPage)).toEqual([1, 2, 3, 4, 5])
    expect(fetchPage).toHaveBeenCalledTimes(3)
  })

  it('stops on an empty page even if total says more', async () => {
    const fetchPage = vi.fn(async (page: number) => ({ data: [], total: 10, page, limit: 2 }))
    expect(await fetchAllPages(fetchPage)).toEqual([])
    expect(fetchPage).toHaveBeenCalledOnce()
  })
})
