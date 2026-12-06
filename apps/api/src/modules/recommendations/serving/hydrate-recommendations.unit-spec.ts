import { beforeEach, describe, expect, it } from '@jest/globals'
import { prismaMock, resetPrismaMock } from '@test/mocks'
import type { RankedCandidate } from './candidate'
import { hydrateRecommendations } from './hydrate-recommendations'

const ranked = (trackId: string, exploration = false): RankedCandidate =>
  ({ trackId, reason: { kind: 'POPULAR' }, exploration }) as RankedCandidate

describe('hydrateRecommendations', () => {
  beforeEach(() => resetPrismaMock())

  it('keeps the ranking order and attaches each reason and exploration flag', async () => {
    prismaMock.track.findMany.mockResolvedValue([{ id: 't2' }, { id: 't1' }] as never)

    const tracks = await hydrateRecommendations(prismaMock, [ranked('t1', true), ranked('t2')])

    expect(tracks).toEqual([
      { id: 't1', reason: { kind: 'POPULAR' }, exploration: true },
      { id: 't2', reason: { kind: 'POPULAR' }, exploration: false },
    ])
  })

  it('drops a track that is no longer public or whose artist was deleted', async () => {
    prismaMock.track.findMany.mockResolvedValue([{ id: 't1' }] as never)

    const tracks = await hydrateRecommendations(prismaMock, [ranked('t1'), ranked('gone')])

    expect(tracks.map(({ id }) => id)).toEqual(['t1'])
    const [query] = prismaMock.track.findMany.mock.calls[0] ?? []
    expect(query?.where).toEqual(
      expect.objectContaining({
        artist: { deletedAt: null },
        id: { in: ['t1', 'gone'] },
      }),
    )
    expect(query?.include).toEqual(
      expect.objectContaining({
        artist: { select: { id: true, username: true, avatar: true } },
      }),
    )
  })
})
