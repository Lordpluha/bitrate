import { beforeEach, describe, expect, it, jest } from '@jest/globals'
import type { PlaybackEventsService } from '@modules/recommendations/playback-events/playback-events.service'
import { type PrismaMock, prismaMock, resetPrismaMock } from '@test/mocks'
import { HistoryService } from './history.service'

describe('HistoryService', () => {
  let prisma: PrismaMock
  let service: HistoryService
  let order: string[]
  const playbackEvents = {
    forget: jest.fn<PlaybackEventsService['forget']>(),
  }

  beforeEach(() => {
    resetPrismaMock()
    prisma = prismaMock
    order = []
    playbackEvents.forget.mockReset()
    playbackEvents.forget.mockImplementation(() => {
      order.push('events')
      return Promise.resolve()
    })
    prisma.listeningHistory.deleteMany.mockImplementation((() => {
      order.push('history')
      return Promise.resolve({ count: 1 })
    }) as never)
    service = new HistoryService(prisma, playbackEvents as unknown as PlaybackEventsService)
  })

  it('clearing the history also forgets every playback event, before the history goes', async () => {
    await service.clearAll('user-1')

    expect(playbackEvents.forget).toHaveBeenCalledWith('user-1')
    expect(prisma.listeningHistory.deleteMany).toHaveBeenCalledWith({ where: { userId: 'user-1' } })
    expect(order).toEqual(['events', 'history'])
  })

  it('removing one track from the history also forgets that track’s playback events', async () => {
    await service.removeTrack('user-1', 'track-1')

    expect(playbackEvents.forget).toHaveBeenCalledWith('user-1', 'track-1')
    expect(prisma.listeningHistory.deleteMany).toHaveBeenCalledWith({
      where: { userId: 'user-1', trackId: 'track-1' },
    })
    expect(order).toEqual(['events', 'history'])
  })

  it('counts distinct playable tracks without loading every group', async () => {
    ;(
      prisma.listeningHistory.groupBy as unknown as jest.Mock<() => Promise<unknown>>
    ).mockResolvedValue([
      { trackId: 'track-2', _max: { listenedAt: new Date('2026-08-02') } },
      { trackId: 'track-1', _max: { listenedAt: new Date('2026-08-01') } },
    ])
    prisma.queryRaw.mockResolvedValue([{ total: 42n }] as never)
    prisma.listeningHistory.findMany.mockResolvedValue([
      { id: 'h1', trackId: 'track-1' },
      { id: 'h2', trackId: 'track-2' },
    ] as never)

    const result = await service.getHistory('user-1', 2, 20)

    expect(result.total).toBe(42)
    expect(result.data.map(({ trackId }) => trackId)).toEqual(['track-2', 'track-1'])
    expect(prisma.listeningHistory.groupBy).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          userId: 'user-1',
          track: { processingStatus: 'READY', deletedAt: null, publishedAt: { not: null } },
        },
        skip: 20,
        take: 20,
      }),
    )
  })

  it('keeps the real total on an empty page and skips the entry lookup', async () => {
    ;(
      prisma.listeningHistory.groupBy as unknown as jest.Mock<() => Promise<unknown>>
    ).mockResolvedValue([])
    prisma.queryRaw.mockResolvedValue([{ total: 7n }] as never)

    await expect(service.getHistory('user-1', 3, 20)).resolves.toEqual({
      data: [],
      total: 7,
      page: 3,
      limit: 20,
    })
    expect(prisma.listeningHistory.findMany).not.toHaveBeenCalled()
  })

  it('records a listen outside a private session', async () => {
    const listenedAt = new Date('2026-10-14T10:00:00.000Z')
    prisma.userSettings.findUnique.mockResolvedValue({ privateSession: false } as never)
    prisma.listeningHistory.create.mockResolvedValue({ id: 'h1', listenedAt } as never)

    const result = await service.record('user-1', 'track-1')

    expect(prisma.listeningHistory.create).toHaveBeenCalledWith({
      data: { userId: 'user-1', trackId: 'track-1' },
      select: { id: true, listenedAt: true },
    })
    expect(result).toEqual({ recorded: true, id: 'h1', listenedAt })
  })

  it('records nothing during a private session', async () => {
    prisma.userSettings.findUnique.mockResolvedValue({ privateSession: true } as never)

    const result = await service.record('user-1', 'track-1')

    expect(prisma.listeningHistory.create).not.toHaveBeenCalled()
    expect(result).toEqual({ recorded: false, id: null, listenedAt: null })
  })
})
