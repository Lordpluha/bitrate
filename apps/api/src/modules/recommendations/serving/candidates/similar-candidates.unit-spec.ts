import { beforeEach, describe, expect, it } from '@jest/globals'
import type { Prisma } from '@prisma/client'
import { prismaMock, resetPrismaMock } from '@test/mocks'
import { loadSimilarCandidates } from './similar-candidates'

const sqlOf = () => prismaMock.$queryRaw.mock.calls[0]?.[0] as unknown as Prisma.Sql

describe('loadSimilarCandidates', () => {
  beforeEach(() => resetPrismaMock())

  it('asks nothing without seeds', async () => {
    await expect(loadSimilarCandidates(prismaMock, [], 10)).resolves.toEqual([])
    expect(prismaMock.$queryRaw).not.toHaveBeenCalled()
  })

  it('weights neighbours by their seeds and names the best seed as the reason', async () => {
    prismaMock.$queryRaw.mockResolvedValue([
      { trackId: 'n1', artistId: 'a1', explicit: false, score: 0.8, seedId: 's1' },
    ] as never)

    const candidates = await loadSimilarCandidates(
      prismaMock,
      [
        { trackId: 's1', weight: 1 },
        { trackId: 's2', weight: 0.5 },
      ],
      10,
    )

    expect(candidates).toEqual([
      {
        trackId: 'n1',
        artistId: 'a1',
        explicit: false,
        score: 0.8,
        source: 'SIMILAR',
        reason: { kind: 'SIMILAR_TO_TRACK', trackId: 's1' },
      },
    ])
    expect(sqlOf().values).toEqual([['s1', 's2'], [1, 0.5], ['s1', 's2'], 10])
  })
})
