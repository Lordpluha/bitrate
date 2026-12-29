import { NS } from '@infra/cache/cache.constants'
import type { CacheService } from '@infra/cache/cache.service'
import { describe, expect, it, jest } from '@jest/globals'
import type { Prisma } from '@prisma/client'
import { ReleaseTrackDeletionService } from './release-track-deletion.service'

type UpdateManyArgs = Prisma.TrackUpdateManyArgs

function setup() {
  const updateMany = jest.fn(async (_args: UpdateManyArgs) => ({ count: 1 }))
  const tx = { track: { updateMany } } as unknown as Prisma.TransactionClient
  const invalidate = jest.fn(async (_namespace: string) => undefined)
  const cache = { invalidate } as unknown as CacheService
  return { service: new ReleaseTrackDeletionService(cache), tx, updateMany, invalidate }
}

describe('ReleaseTrackDeletionService.remove', () => {
  const deletedAt = new Date('2026-01-02T03:04:05.000Z')

  it('unpublishes the tracks no other live released release still carries', async () => {
    const { service, tx, updateMany } = setup()

    await service.remove(tx, ['t1', 't2'], deletedAt)

    expect(updateMany).toHaveBeenNthCalledWith(1, {
      where: {
        id: { in: ['t1', 't2'] },
        releases: { none: { release: { deletedAt: null, status: 'RELEASED' } } },
      },
      data: { publishedAt: null },
    })
  })

  it('soft-deletes the tracks no other live release still carries and frees their ISRC', async () => {
    const { service, tx, updateMany } = setup()

    await service.remove(tx, ['t1', 't2'], deletedAt)

    expect(updateMany).toHaveBeenCalledTimes(2)
    expect(updateMany).toHaveBeenNthCalledWith(2, {
      where: { id: { in: ['t1', 't2'] }, releases: { none: { release: { deletedAt: null } } } },
      data: { deletedAt, publishedAt: null, isrc: null },
    })
  })
})

describe('ReleaseTrackDeletionService.invalidateCaches', () => {
  it('drops the cached track and search results', async () => {
    const { service, invalidate } = setup()

    await service.invalidateCaches()

    expect(invalidate).toHaveBeenCalledTimes(2)
    expect(invalidate).toHaveBeenCalledWith(NS.TRACKS)
    expect(invalidate).toHaveBeenCalledWith(NS.SEARCH)
  })
})
