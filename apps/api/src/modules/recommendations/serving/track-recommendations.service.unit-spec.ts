import type { CacheService } from '@infra/cache/cache.service'
import { beforeEach, describe, expect, it, jest } from '@jest/globals'
import { NotFoundException } from '@nestjs/common'
import { prismaMock, resetPrismaMock } from '@test/mocks'
import type { NotInterestedService } from '../taste/not-interested.service'
import type { Candidate, CandidateSource } from './candidate'
import { loadCatalogueCandidates } from './candidates/catalogue-candidates'
import { loadFollowedArtistCandidates } from './candidates/followed-artist-candidates'
import { loadFriendsCandidates } from './candidates/friends-candidates'
import { loadPickedGenreCandidates } from './candidates/picked-genre-candidates'
import { loadSimilarCandidates } from './candidates/similar-candidates'
import { loadTasteSeeds } from './candidates/taste-seeds'
import { EMPTY_FILTER } from './filter-candidates'
import { loadServingFilter } from './load-serving-filter'
import { TrackRecommendationsService } from './track-recommendations.service'

jest.mock('./candidates/catalogue-candidates')
jest.mock('./candidates/followed-artist-candidates')
jest.mock('./candidates/friends-candidates')
jest.mock('./candidates/picked-genre-candidates')
jest.mock('./candidates/similar-candidates')
jest.mock('./candidates/taste-seeds')
jest.mock('./load-serving-filter')

const similar = jest.mocked(loadSimilarCandidates)
const catalogue = jest.mocked(loadCatalogueCandidates)
const seeds = jest.mocked(loadTasteSeeds)
const filter = jest.mocked(loadServingFilter)

const candidate = (trackId: string, source: CandidateSource = 'SIMILAR'): Candidate => ({
  trackId,
  artistId: `artist-${trackId}`,
  explicit: false,
  source,
  score: 1,
  reason: { kind: 'POPULAR' },
})

const service = () =>
  new TrackRecommendationsService(
    prismaMock,
    { wrap: (_n: string, _k: string, _t: number, fn: () => unknown) => fn() } as CacheService,
    {} as NotInterestedService,
  )

/** Hydration returns every requested published track. */
const publishEverything = () =>
  prismaMock.track.findMany.mockImplementation((async (args: { where: { id: { in: string[] } } }) =>
    args.where.id.in.map((id) => ({ id }))) as never)

describe('TrackRecommendationsService', () => {
  beforeEach(() => {
    resetPrismaMock()
    jest.clearAllMocks()
    similar.mockResolvedValue([])
    catalogue.mockResolvedValue([])
    seeds.mockResolvedValue([])
    filter.mockResolvedValue(EMPTY_FILTER)
    jest.mocked(loadFollowedArtistCandidates).mockResolvedValue([])
    jest.mocked(loadFriendsCandidates).mockResolvedValue([])
    jest.mocked(loadPickedGenreCandidates).mockResolvedValue([])
    prismaMock.track.findFirst.mockResolvedValue({ id: 'seed' } as never)
    publishEverything()
    prismaMock.artist.findMany.mockResolvedValue([])
    prismaMock.genre.findMany.mockResolvedValue([])
  })

  it("starts a listener's list from their taste and hides those seed tracks", async () => {
    seeds.mockResolvedValue([{ trackId: 'liked', weight: 3 }])
    similar.mockResolvedValue([candidate('near')])

    const tracks = await service().forListener('user-1', 10)

    expect(similar.mock.calls[0]?.slice(1)).toEqual([[{ trackId: 'liked', weight: 3 }], 200])
    expect(filter.mock.calls[0]?.slice(2)).toEqual([
      'user-1',
      {
        hideRecent: true,
        exclude: ['liked'],
      },
    ])
    expect(tracks.map(({ id }) => id)).toEqual(['near'])
  })

  it('returns every track with its reason and exploration flag', async () => {
    similar.mockResolvedValue([candidate('near')])

    const [track] = await service().forListener('user-1', 10)

    expect(track).toEqual({ id: 'near', reason: { kind: 'POPULAR' }, exploration: false })
  })

  it('rejects similar tracks for a track that is not published', async () => {
    prismaMock.track.findFirst.mockResolvedValue(null)

    await expect(service().similarTo('gone', undefined, 5)).rejects.toThrow(NotFoundException)
  })

  it('fills similar tracks with popular ones while neighbours are few', async () => {
    similar.mockResolvedValue([candidate('near')])
    catalogue.mockResolvedValue([candidate('hit', 'POPULAR')])

    const tracks = await service().similarTo('seed', undefined, 5)

    expect(tracks.map(({ id }) => id)).toEqual(['near', 'hit'])
  })

  it('leaves popular tracks out once neighbours fill the list', async () => {
    similar.mockResolvedValue([candidate('n1'), candidate('n2')])
    /** Scored far above the neighbours, so it would lead the list if it were let in. */
    catalogue.mockResolvedValue([{ ...candidate('hit', 'POPULAR'), score: 100 }])

    const tracks = await service().similarTo('seed', undefined, 2)

    expect(tracks.map(({ id }) => id)).toEqual(['n1', 'n2'])
  })

  it("seeds a radio with the track first and the listener's taste scaled down", async () => {
    seeds.mockResolvedValue([
      { trackId: 'seed', weight: 9 },
      { trackId: 'liked', weight: 4 },
      { trackId: 'other', weight: 2 },
    ])

    await service().radio('seed', 'user-1', 10)

    expect(similar.mock.calls[0]?.slice(1)).toEqual([
      [
        { trackId: 'seed', weight: 1 },
        { trackId: 'liked', weight: expect.closeTo(0.3 * (4 / 9)) },
        { trackId: 'other', weight: expect.closeTo(0.3 * (2 / 9)) },
      ],
      200,
    ])
  })

  it('seeds a guest radio with the track alone', async () => {
    await service().radio('seed', undefined, 10)

    expect(seeds).not.toHaveBeenCalled()
    expect(similar.mock.calls[0]?.slice(1)).toEqual([[{ trackId: 'seed', weight: 1 }], 200])
  })

  it('offers a new listener tracks from the genres they picked', async () => {
    jest.mocked(loadPickedGenreCandidates).mockResolvedValue([
      {
        ...candidate('rock-hit', 'PICKED_GENRE'),
        reason: { kind: 'PICKED_GENRE', genreId: 'rock' },
      },
    ])

    const [track] = await service().forListener('new-listener', 10)

    expect(track).toEqual(
      expect.objectContaining({
        id: 'rock-hit',
        reason: { kind: 'PICKED_GENRE', genreId: 'rock' },
      }),
    )
  })
})
