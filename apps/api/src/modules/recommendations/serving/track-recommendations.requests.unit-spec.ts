import type { CacheService } from '@infra/cache/cache.service'
import { beforeEach, describe, expect, it, jest } from '@jest/globals'
import { PUBLIC_TRACK_WHERE } from '@modules/tracks/orm'
import { prismaMock, resetPrismaMock } from '@test/mocks'
import type { NotInterestedService } from '../taste/not-interested.service'
import { loadCatalogueCandidates } from './candidates/catalogue-candidates'
import { loadFollowedArtistCandidates } from './candidates/followed-artist-candidates'
import { loadFriendsCandidates } from './candidates/friends-candidates'
import { loadPickedGenreCandidates } from './candidates/picked-genre-candidates'
import { loadSimilarCandidates } from './candidates/similar-candidates'
import { loadTasteSeeds } from './candidates/taste-seeds'
import { EMPTY_FILTER } from './filter-candidates'
import { loadServingFilter } from './load-serving-filter'
import { rankCandidates } from './rank-candidates'
import { SERVING_PARAMS } from './serving-params'
import { TrackRecommendationsService } from './track-recommendations.service'

jest.mock('./candidates/catalogue-candidates')
jest.mock('./candidates/followed-artist-candidates')
jest.mock('./candidates/friends-candidates')
jest.mock('./candidates/picked-genre-candidates')
jest.mock('./candidates/similar-candidates')
jest.mock('./candidates/taste-seeds')
jest.mock('./load-serving-filter')
jest.mock('./rank-candidates', () => {
  const actual = jest.requireActual<typeof import('./rank-candidates')>('./rank-candidates')
  return { rankCandidates: jest.fn(actual.rankCandidates) }
})

const similar = jest.mocked(loadSimilarCandidates)
const catalogue = jest.mocked(loadCatalogueCandidates)
const filter = jest.mocked(loadServingFilter)
const rank = jest.mocked(rankCandidates)

const service = () =>
  new TrackRecommendationsService(
    prismaMock,
    { wrap: (_n: string, _k: string, _t: number, fn: () => unknown) => fn() } as CacheService,
    {} as NotInterestedService,
  )

/** What each request asked the ranker for: the list size and the exploration share. */
const ranking = () => {
  const options = rank.mock.calls[0]?.[1]
  return { limit: options?.limit, explorationShare: options?.explorationShare }
}

describe('TrackRecommendationsService requests', () => {
  beforeEach(() => {
    resetPrismaMock()
    jest.clearAllMocks()
    similar.mockResolvedValue([])
    catalogue.mockResolvedValue([])
    filter.mockResolvedValue(EMPTY_FILTER)
    jest.mocked(loadTasteSeeds).mockResolvedValue([])
    jest.mocked(loadFollowedArtistCandidates).mockResolvedValue([])
    jest.mocked(loadFriendsCandidates).mockResolvedValue([])
    jest.mocked(loadPickedGenreCandidates).mockResolvedValue([])
    prismaMock.track.findFirst.mockResolvedValue({ id: 'seed' } as never)
    prismaMock.track.findMany.mockResolvedValue([])
  })

  it('looks the seed track up among published tracks only', async () => {
    await service().similarTo('seed', undefined, 5)

    expect(prismaMock.track.findFirst.mock.calls[0]?.[0]).toEqual({
      where: { id: 'seed', ...PUBLIC_TRACK_WHERE },
      select: { id: true },
    })
  })

  it('asks for twice the neighbours and popular tracks a similar list needs', async () => {
    await service().similarTo('seed', 'user-1', 5)

    expect(similar.mock.calls[0]?.slice(1)).toEqual([[{ trackId: 'seed', weight: 1 }], 10])
    expect(catalogue.mock.calls[0]?.slice(1)).toEqual(['POPULAR', 10])
    expect(filter.mock.calls[0]?.slice(2)).toEqual([
      'user-1',
      { hideRecent: false, exclude: ['seed'] },
    ])
    expect(ranking()).toEqual({ limit: 5, explorationShare: 0 })
  })

  it('lets a radio replay recent tracks but never the seed, and explores', async () => {
    await service().radio('seed', 'user-1', 20)

    expect(filter.mock.calls[0]?.slice(2)).toEqual([
      'user-1',
      { hideRecent: false, exclude: ['seed'] },
    ])
    expect(catalogue.mock.calls.map((call) => call[1])).toEqual(['FRESH', 'POPULAR'])
    expect(ranking()).toEqual({ limit: 20, explorationShare: SERVING_PARAMS.explorationShare })
  })

  it("explores in a listener's own list", async () => {
    await service().forListener('user-1', 30)

    expect(ranking()).toEqual({ limit: 30, explorationShare: SERVING_PARAMS.explorationShare })
    expect(SERVING_PARAMS.explorationShare).toBeGreaterThan(0)
  })
})
