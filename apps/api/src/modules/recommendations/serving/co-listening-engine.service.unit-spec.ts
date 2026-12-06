import type { AppConfig } from '@common/config'
import { describe, expect, it, jest } from '@jest/globals'
import type { ConfigService } from '@nestjs/config'
import { CoListeningEngine } from './co-listening-engine.service'
import type { SimilarArtistsService } from './similar-artists.service'
import type { TrackRecommendationsService } from './track-recommendations.service'

const forListener = jest.fn<TrackRecommendationsService['forListener']>()
const closestArtistIds = jest.fn<SimilarArtistsService['closestArtistIds']>()

const engine = (value: string | undefined) => {
  const get = jest.fn((_key: string, _options: { infer: true }) => value)
  const config = { get } as unknown as ConfigService<AppConfig>
  return {
    engine: new CoListeningEngine(
      config,
      { forListener } as unknown as TrackRecommendationsService,
      { closestArtistIds } as unknown as SimilarArtistsService,
    ),
    get,
  }
}

describe('CoListeningEngine', () => {
  it('turns on only when RECOMMENDATIONS_ENGINE is co-listening', () => {
    const on = engine('co-listening')

    expect(on.engine.enabled).toBe(true)
    expect(on.get).toHaveBeenCalledWith('RECOMMENDATIONS_ENGINE', { infer: true })
    expect(engine('genre').engine.enabled).toBe(false)
    expect(engine(undefined).engine.enabled).toBe(false)
  })

  it('passes personal tracks and related artists through to their services', async () => {
    forListener.mockResolvedValue([])
    closestArtistIds.mockResolvedValue(['a2'])
    const { engine: on } = engine('co-listening')

    await on.personalTracks('u1', 20)
    await expect(on.closestArtistIds('a1', 6)).resolves.toEqual(['a2'])

    expect(forListener).toHaveBeenCalledWith('u1', 20)
    expect(closestArtistIds).toHaveBeenCalledWith('a1', 6)
  })
})
