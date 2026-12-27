import { NS } from '@infra/cache/cache.constants'
import { describe, expect, it, jest } from '@jest/globals'
import { makeCacheMock } from '@test/mocks'
import { invalidateTrackCaches } from './track-caches'

describe('invalidateTrackCaches', () => {
  it('drops both the track and the search cache namespaces', async () => {
    const cache = makeCacheMock()

    await invalidateTrackCaches(cache)

    const invalidate = jest.mocked(cache.invalidate)
    expect(invalidate).toHaveBeenCalledTimes(2)
    expect(invalidate).toHaveBeenCalledWith(NS.TRACKS)
    expect(invalidate).toHaveBeenCalledWith(NS.SEARCH)
  })

  it('waits for the invalidations and surfaces their failure', async () => {
    const cache = makeCacheMock()
    const invalidate = jest.mocked(cache.invalidate)
    invalidate.mockRejectedValueOnce(new Error('redis down') as never)

    await expect(invalidateTrackCaches(cache)).rejects.toThrow('redis down')
  })
})
