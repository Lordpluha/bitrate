import { beforeEach, describe, expect, it } from '@jest/globals'
import { prismaMock, resetPrismaMock } from '@test/mocks'
import type { RecommendationEventInput } from './dtos/record-recommendation-events.dto'
import { RecommendationEventsService } from './recommendation-events.service'

const event = (trackId: string, extra: Partial<RecommendationEventInput> = {}) => ({
  trackId,
  surface: 'FEED' as const,
  action: 'IMPRESSION' as const,
  position: 0,
  occurredAt: '2026-12-06T10:00:00.000Z',
  ...extra,
})

describe('RecommendationEventsService.record', () => {
  const service = () => new RecommendationEventsService(prismaMock)

  beforeEach(() => {
    resetPrismaMock()
    prismaMock.userSettings.findUnique.mockResolvedValue(null)
    prismaMock.track.findMany.mockResolvedValue([{ id: 'known' }] as never)
    prismaMock.recommendationEvent.createMany.mockResolvedValue({ count: 1 })
  })

  it('stores nothing during a private session', async () => {
    prismaMock.userSettings.findUnique.mockResolvedValue({ privateSession: true } as never)

    expect(await service().record('user-1', [event('known')])).toEqual({ recorded: 0 })
    expect(prismaMock.recommendationEvent.createMany).not.toHaveBeenCalled()
  })

  it('drops events for tracks that are not in the catalogue', async () => {
    await service().record('user-1', [event('known'), event('gone')])

    expect(prismaMock.recommendationEvent.createMany).toHaveBeenCalledWith({
      data: [
        {
          userId: 'user-1',
          trackId: 'known',
          surface: 'FEED',
          action: 'IMPRESSION',
          reasonKind: null,
          position: 0,
          exploration: false,
          occurredAt: new Date('2026-12-06T10:00:00.000Z'),
        },
      ],
    })
  })

  it('keeps the reason and exploration flag the client sent', async () => {
    await service().record('user-1', [
      event('known', { reasonKind: 'POPULAR', exploration: true, action: 'SAVE', position: 4 }),
    ])

    expect(prismaMock.recommendationEvent.createMany).toHaveBeenCalledWith({
      data: [
        expect.objectContaining({
          reasonKind: 'POPULAR',
          exploration: true,
          action: 'SAVE',
          position: 4,
        }),
      ],
    })
  })

  it('writes nothing when every track is unknown', async () => {
    expect(await service().record('user-1', [event('gone')])).toEqual({ recorded: 0 })
    expect(prismaMock.recommendationEvent.createMany).not.toHaveBeenCalled()
  })

  it('reports how many events were stored', async () => {
    prismaMock.recommendationEvent.createMany.mockResolvedValue({ count: 2 })

    expect(await service().record('user-1', [event('known'), event('known')])).toEqual({
      recorded: 2,
    })
  })
})

describe('RecommendationEventsService.removeExpired', () => {
  beforeEach(() => resetPrismaMock())

  it('deletes in batches until a batch comes back short', async () => {
    prismaMock.$executeRaw.mockResolvedValueOnce(10_000).mockResolvedValueOnce(3)

    expect(await new RecommendationEventsService(prismaMock).removeExpired()).toBe(10_003)
    expect(prismaMock.$executeRaw).toHaveBeenCalledTimes(2)
  })
})
