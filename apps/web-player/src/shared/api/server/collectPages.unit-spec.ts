import { describe, expect, it, vi } from 'vitest'
import { collectPages } from './collectPages'

/** A paginated list of `total` numbers, two per page. */
const listOf = (total: number) =>
  vi.fn(async (page: number) => ({
    data: Array.from({ length: total }, (_, i) => i).slice(
      (page - 1) * 2,
      page * 2,
    ),
    total,
  }))

describe('collectPages', () => {
  it('reads every page and no more', async () => {
    const readPage = listOf(5)

    expect(await collectPages({ maxItems: 100, readPage })).toEqual([
      0, 1, 2, 3, 4,
    ])
    expect(readPage).toHaveBeenCalledTimes(3)
  })

  it('stops at the limit', async () => {
    expect(await collectPages({ maxItems: 3, readPage: listOf(9) })).toEqual([
      0, 1, 2,
    ])
  })

  it('reads no page past the one that reaches the limit', async () => {
    const readPage = listOf(9)

    expect(await collectPages({ maxItems: 2, readPage })).toEqual([0, 1])
    expect(readPage).toHaveBeenCalledOnce()
  })

  it('stops when the list shrinks while it is read', async () => {
    const readPage = vi.fn(async () => ({ data: [], total: 4 }))

    expect(await collectPages({ maxItems: 100, readPage })).toEqual([])
    expect(readPage).toHaveBeenCalledOnce()
  })
})
