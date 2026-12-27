import { beforeEach, describe, expect, it, jest } from '@jest/globals'
import type { PlaybackEventsService } from '@modules/recommendations/playback-events/playback-events.service'
import { type PrismaMock, prismaMock, resetPrismaMock } from '@test/mocks'
import { HistoryService } from './history.service'

/** A grouped history row as `groupBy` returns it. */
type GroupRow = { trackId: string; _max: { listenedAt: Date } }

const PUBLIC_TRACK = {
  processingStatus: 'READY' as const,
  deletedAt: null,
  publishedAt: { not: null },
}

const TRACK_SELECT = {
  id: true,
  title: true,
  cover: true,
  duration: true,
  artistId: true,
  artist: { select: { id: true, username: true, avatar: true } },
}

describe('HistoryService.getHistory', () => {
  let prisma: PrismaMock
  let service: HistoryService

  const mockGroups = (rows: GroupRow[]) => {
    ;(
      prisma.listeningHistory.groupBy as unknown as jest.Mock<() => Promise<GroupRow[]>>
    ).mockResolvedValue(rows)
  }

  beforeEach(() => {
    resetPrismaMock()
    prisma = prismaMock
    service = new HistoryService(prisma, {
      forget: jest.fn(),
    } as unknown as PlaybackEventsService)
  })

  it('groups the history per track, newest listen first with a stable track tie-break', async () => {
    mockGroups([])
    prisma.queryRaw.mockResolvedValue([{ total: 0n }] as never)

    await service.getHistory('user-1', 1, 10)

    expect(prisma.listeningHistory.groupBy).toHaveBeenCalledWith({
      by: ['trackId'],
      where: { userId: 'user-1', track: PUBLIC_TRACK },
      _max: { listenedAt: true },
      orderBy: [{ _max: { listenedAt: 'desc' } }, { trackId: 'asc' }],
      skip: 0,
      take: 10,
    })
  })

  it('loads the latest public entry of each track on the page with the track details', async () => {
    mockGroups([
      { trackId: 'track-2', _max: { listenedAt: new Date('2026-08-02') } },
      { trackId: 'track-1', _max: { listenedAt: new Date('2026-08-01') } },
    ])
    prisma.queryRaw.mockResolvedValue([{ total: 2n }] as never)
    prisma.listeningHistory.findMany.mockResolvedValue([] as never)

    await service.getHistory('user-1', 1, 20)

    expect(prisma.listeningHistory.findMany).toHaveBeenCalledWith({
      where: {
        userId: 'user-1',
        track: PUBLIC_TRACK,
        trackId: { in: ['track-2', 'track-1'] },
      },
      orderBy: { listenedAt: 'desc' },
      distinct: ['trackId'],
      select: { id: true, listenedAt: true, trackId: true, track: { select: TRACK_SELECT } },
    })
  })

  it('reports a zero total when the count query returns no row', async () => {
    mockGroups([])
    prisma.queryRaw.mockResolvedValue([] as never)

    await expect(service.getHistory('user-1', 1, 20)).resolves.toEqual({
      data: [],
      total: 0,
      page: 1,
      limit: 20,
    })
  })

  it('drops a grouped track whose entry is no longer found, keeping the page order', async () => {
    mockGroups([
      { trackId: 'track-3', _max: { listenedAt: new Date('2026-08-03') } },
      { trackId: 'track-2', _max: { listenedAt: new Date('2026-08-02') } },
      { trackId: 'track-1', _max: { listenedAt: new Date('2026-08-01') } },
    ])
    prisma.queryRaw.mockResolvedValue([{ total: 3n }] as never)
    const first = { id: 'h1', trackId: 'track-1' }
    const third = { id: 'h3', trackId: 'track-3' }
    prisma.listeningHistory.findMany.mockResolvedValue([first, third] as never)

    const result = await service.getHistory('user-1', 1, 20)

    expect(result.data).toEqual([third, first])
    expect(result.total).toBe(3)
  })
})
