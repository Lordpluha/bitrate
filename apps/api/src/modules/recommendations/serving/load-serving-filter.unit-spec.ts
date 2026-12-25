import { readUserSettings } from '@common/user-settings'
import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals'
import { prismaMock, resetPrismaMock } from '@test/mocks'
import type { NotInterestedService } from '../taste/not-interested.service'
import { EMPTY_FILTER } from './filter-candidates'
import { loadServingFilter } from './load-serving-filter'
import { SERVING_PARAMS } from './serving-params'

jest.mock('@common/user-settings')

const settings = jest.mocked(readUserSettings)
const NOW = new Date('2026-12-06T12:00:00Z')

const hiddenIds = jest.fn<NotInterestedService['hiddenIds']>()
const notInterested = { hiddenIds } as unknown as NotInterestedService

describe('loadServingFilter', () => {
  beforeEach(() => {
    resetPrismaMock()
    jest.useFakeTimers().setSystemTime(NOW)
    settings.mockResolvedValue({ explicitContent: true } as never)
    hiddenIds.mockResolvedValue({ artistIds: ['hidden-artist'], trackIds: ['hidden-track'] })
    prismaMock.playbackEvent.findMany.mockResolvedValue([{ trackId: 'recent' }] as never)
  })

  afterEach(() => {
    jest.useRealTimers()
  })

  it('only leaves out the given tracks for a signed-out listener', async () => {
    const filter = await loadServingFilter(prismaMock, notInterested, undefined, {
      exclude: ['seed'],
      hideRecent: true,
    })

    expect(filter).toEqual({ ...EMPTY_FILTER, excludedTrackIds: new Set(['seed']) })
    expect(hiddenIds).not.toHaveBeenCalled()
    expect(prismaMock.playbackEvent.findMany).not.toHaveBeenCalled()
  })

  it('leaves out the seed, hidden tracks and artists and recent plays', async () => {
    const filter = await loadServingFilter(prismaMock, notInterested, 'u1', {
      exclude: ['seed'],
      hideRecent: true,
    })

    expect(filter).toEqual({
      excludedArtistIds: new Set(['hidden-artist']),
      excludedTrackIds: new Set(['seed', 'hidden-track', 'recent']),
      hideExplicit: false,
    })
    expect(hiddenIds).toHaveBeenCalledWith('u1')
    const since = new Date(NOW.getTime() - SERVING_PARAMS.recentlyPlayedDays * 24 * 60 * 60 * 1000)
    expect(prismaMock.playbackEvent.findMany.mock.calls[0]?.[0]).toEqual({
      where: { userId: 'u1', startedAt: { gte: since } },
      distinct: ['trackId'],
      select: { trackId: true },
    })
  })

  it('keeps recent plays when the surface allows them', async () => {
    const filter = await loadServingFilter(prismaMock, notInterested, 'u1', {
      hideRecent: false,
    })

    expect(filter.excludedTrackIds).toEqual(new Set(['hidden-track']))
    expect(prismaMock.playbackEvent.findMany).not.toHaveBeenCalled()
  })

  it('hides explicit tracks when the listener turned them off', async () => {
    settings.mockResolvedValue({ explicitContent: false } as never)

    const filter = await loadServingFilter(prismaMock, notInterested, 'u1', {
      hideRecent: false,
    })

    expect(filter.hideExplicit).toBe(true)
  })
})
