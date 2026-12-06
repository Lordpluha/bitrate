import type { PrismaService } from '@infra/prisma/prisma.service'
import { describe, expect, it, jest } from '@jest/globals'
import { TrackSimilarityService } from './track-similarity.service'

const listen = (userId: string, trackId: string) => ({ userId, trackId, affinity: 1 })

const makePrisma = (affinities: ReturnType<typeof listen>[]) => {
  const tx = {
    trackSimilarity: {
      deleteMany: jest.fn(async (_args: unknown) => ({ count: 0 })),
      createMany: jest.fn(async (_args: unknown) => ({ count: 0 })),
    },
  }
  const prisma = {
    $queryRaw: jest.fn(async () => affinities),
    $transaction: jest.fn(async (work: (client: typeof tx) => Promise<void>) => work(tx)),
  }
  return { prisma: prisma as unknown as PrismaService, tx }
}

describe('TrackSimilarityService.rebuild', () => {
  const now = new Date('2026-12-06T03:00:00Z')

  it('replaces the table with the new neighbours in one transaction', async () => {
    const { prisma, tx } = makePrisma([
      listen('u1', 'a'),
      listen('u1', 'b'),
      listen('u2', 'a'),
      listen('u2', 'b'),
    ])

    const stored = await new TrackSimilarityService(prisma).rebuild(now)

    expect(stored).toBe(2)
    expect(tx.trackSimilarity.deleteMany).toHaveBeenCalledWith({})
    expect(tx.trackSimilarity.createMany).toHaveBeenCalledWith({
      data: [
        expect.objectContaining({ trackId: 'a', similarTrackId: 'b', computedAt: now }),
        expect.objectContaining({ trackId: 'b', similarTrackId: 'a', computedAt: now }),
      ],
    })
    expect(tx.trackSimilarity.deleteMany.mock.invocationCallOrder[0]).toBeLessThan(
      tx.trackSimilarity.createMany.mock.invocationCallOrder[0] ?? 0,
    )
  })

  it('empties the table when nobody shares a track any more', async () => {
    const { prisma, tx } = makePrisma([listen('u1', 'a')])

    const stored = await new TrackSimilarityService(prisma).rebuild(now)

    expect(stored).toBe(0)
    expect(tx.trackSimilarity.deleteMany).toHaveBeenCalledWith({})
    expect(tx.trackSimilarity.createMany).not.toHaveBeenCalled()
  })
})
