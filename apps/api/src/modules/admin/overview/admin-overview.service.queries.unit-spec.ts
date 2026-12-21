import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals'
import type { AdminAuditService } from '@modules/admin/audit'
import type { Prisma } from '@prisma/client'
import { type PrismaMock, prismaMock, resetPrismaMock } from '@test/mocks'
import { AdminOverviewService, STUCK_AFTER_MS } from './admin-overview.service'

const NOW = new Date('2026-09-17T12:00:00.000Z')

/** The jest mock surface of an overloaded Prisma method (`groupBy`, `queryRaw`) this spec uses. */
type CallsMock<TArgs> = {
  mockResolvedValue: (value: unknown[]) => void
  mockResolvedValueOnce: (value: unknown[]) => CallsMock<TArgs>
  mock: { calls: [TArgs][] }
}

const trackGroupBy = (prisma: PrismaMock) => prisma.track.groupBy as unknown as CallsMock<unknown>
const reportGroupBy = (prisma: PrismaMock) =>
  prisma.moderationReport.groupBy as unknown as CallsMock<unknown>
const queryRaw = (prisma: PrismaMock) => prisma.queryRaw as unknown as CallsMock<Prisma.Sql>

describe('AdminOverviewService queries', () => {
  let service: AdminOverviewService
  let prisma: PrismaMock

  beforeEach(() => {
    resetPrismaMock()
    prisma = prismaMock
    const audit = { findRecent: jest.fn() } as unknown as jest.Mocked<AdminAuditService>
    audit.findRecent.mockResolvedValue([])
    service = new AdminOverviewService(prisma, audit)

    jest.useFakeTimers()
    jest.setSystemTime(NOW)

    prisma.moderationReport.count.mockResolvedValue(0)
    prisma.track.count.mockResolvedValue(0)
    prisma.user.count.mockResolvedValue(0)
    prisma.artist.count.mockResolvedValue(0)
    trackGroupBy(prisma).mockResolvedValue([])
    reportGroupBy(prisma).mockResolvedValue([])
    queryRaw(prisma).mockResolvedValue([])
  })

  afterEach(() => {
    jest.useRealTimers()
  })

  it('treats a track as stuck after thirty minutes of processing', () => {
    expect(STUCK_AFTER_MS).toBe(1_800_000)
  })

  describe('getOverview', () => {
    it('counts reviewing reports by their status', async () => {
      await service.getOverview()

      expect(prisma.moderationReport.count).toHaveBeenCalledWith({
        where: { status: 'REVIEWING' },
      })
    })

    it('groups live tracks by processing status with a row count', async () => {
      await service.getOverview()

      expect(trackGroupBy(prisma).mock.calls).toEqual([
        [{ by: ['processingStatus'], where: { deletedAt: null }, _count: { _all: true } }],
      ])
    })

    it('counts only soft-deleted listeners and artists as deactivated', async () => {
      await service.getOverview()

      const deactivated = { where: { deletedAt: { not: null } } }
      expect(prisma.user.count).toHaveBeenCalledWith(deactivated)
      expect(prisma.artist.count).toHaveBeenCalledWith(deactivated)
    })
  })

  describe('getSeries', () => {
    it('passes a stuck cut thirty minutes in the past to the uploads query', async () => {
      await service.getSeries(3)

      const uploadsSql = queryRaw(prisma).mock.calls[0]?.[0]
      const [cutoff] = uploadsSql?.values ?? []
      expect(cutoff).toEqual(new Date(NOW.getTime() - STUCK_AFTER_MS))
    })

    it('counts each daily series from its own table and timestamp column', async () => {
      await service.getSeries(3)

      const sources = queryRaw(prisma)
        .mock.calls.slice(1)
        .map(([sql]) => sql.sql.replace(/\s+/g, ' '))
      expect(sources).toEqual([
        expect.stringContaining(
          `date_trunc('day', "createdAt")::date AS day, COUNT(*)::int AS count FROM "User" WHERE "createdAt" >=`,
        ),
        expect.stringContaining(
          `date_trunc('day', "createdAt")::date AS day, COUNT(*)::int AS count FROM "Artist" WHERE "createdAt" >=`,
        ),
        expect.stringContaining(
          `date_trunc('day', "listenedAt")::date AS day, COUNT(*)::int AS count FROM "ListeningHistory" WHERE "listenedAt" >=`,
        ),
        expect.stringContaining(
          `date_trunc('day', "createdAt")::date AS day, COUNT(*)::int AS count FROM "ModerationReport" WHERE "createdAt" >=`,
        ),
      ])
    })

    it('groups every report by status with a row count', async () => {
      await service.getSeries(3)

      expect(reportGroupBy(prisma).mock.calls).toEqual([
        [{ by: ['status'], _count: { _all: true } }],
      ])
    })
  })

  describe('getReportsByType', () => {
    it('ignores a known-type row whose day falls outside the window', async () => {
      queryRaw(prisma).mockResolvedValueOnce([
        { day: new Date('2026-09-01T00:00:00.000Z'), entityType: 'track', count: 6 },
      ])

      const result = await service.getReportsByType(3)

      const track = result.series.find((entry) => entry.entityType === 'track')
      expect(track?.counts).toEqual([0, 0, 0])
      expect(Object.keys(track?.counts ?? {})).toEqual(['0', '1', '2'])
    })

    it('adds up rows that land in the same day and entity type', async () => {
      const day = new Date('2026-09-16T00:00:00.000Z')
      queryRaw(prisma).mockResolvedValueOnce([
        { day, entityType: 'album', count: 2 },
        { day, entityType: 'album', count: 3 },
      ])

      const result = await service.getReportsByType(3)

      const album = result.series.find((entry) => entry.entityType === 'album')
      expect(album).toEqual({ entityType: 'album', counts: [0, 5, 0], total: 5 })
    })
  })
})
