import { beforeEach, describe, expect, it } from '@jest/globals'
import { readCsvExport } from '@modules/admin/shared/__tests__/read-csv-export'
import type { Prisma } from '@prisma/client'
import { type PrismaMock, prismaMock, resetPrismaMock } from '@test/mocks'

import { buildTrackWithArtist } from './__tests__/fixtures/admin-tracks.fixtures'
import { AdminTrackListService } from './admin-track-list.service'
import { TRACK_ROW_SELECT } from './orm'

const rawQuery = (prisma: PrismaMock): Prisma.Sql => {
  const [call] = prisma.queryRaw.mock.calls
  if (!call) throw new Error('queryRaw was not called')
  return call[0] as Prisma.Sql
}

describe('AdminTrackListService queries', () => {
  let service: AdminTrackListService
  let prisma: PrismaMock

  beforeEach(() => {
    resetPrismaMock()
    prisma = prismaMock
    service = new AdminTrackListService(prisma)
    prisma.track.count.mockResolvedValue(0)
  })

  describe('attention-first list', () => {
    it('applies the filters to the raw id query', async () => {
      prisma.queryRaw.mockResolvedValue([] as never)

      await service.findAll({ status: 'deactivated', processingStatus: 'FAILED', q: 'beat' })

      const query = rawQuery(prisma)
      expect(query.strings.join(' ')).toContain('"deletedAt" IS NOT NULL')
      expect(query.values).toEqual(expect.arrayContaining(['FAILED', '%beat%']))
    })

    it('offsets the raw query by the pages before the requested one', async () => {
      prisma.queryRaw.mockResolvedValue([] as never)

      await service.findAll({ page: 3, limit: 10 })

      expect(rawQuery(prisma).values).toEqual([20, 10])
    })

    it('hydrates exactly the ids the raw query returned', async () => {
      prisma.queryRaw.mockResolvedValue([{ id: 't1' }, { id: 't2' }] as never)
      prisma.track.findMany.mockResolvedValue([] as never)

      await service.findAll({})

      expect(prisma.track.findMany).toHaveBeenCalledWith({
        where: { id: { in: ['t1', 't2'] } },
        select: TRACK_ROW_SELECT,
      })
    })
  })

  describe('sorted list', () => {
    it('filters both the page and the count', async () => {
      prisma.track.findMany.mockResolvedValue([] as never)

      await service.findAll({ sort: 'title', status: 'deactivated' })

      const where = { deletedAt: { not: null } }
      expect(prisma.track.findMany).toHaveBeenCalledWith(expect.objectContaining({ where }))
      expect(prisma.track.count).toHaveBeenCalledWith({ where })
    })

    it('skips the rows of the pages before the requested one', async () => {
      prisma.track.findMany.mockResolvedValue([buildTrackWithArtist({ id: 't1' })] as never)

      const result = await service.findAll({ sort: 'title', page: 3, limit: 10 })

      expect(prisma.track.findMany).toHaveBeenCalledWith(
        expect.objectContaining({ skip: 20, take: 10 }),
      )
      expect(result).toMatchObject({ page: 3, limit: 10 })
    })
  })

  describe('export without sort', () => {
    it('applies the filters to the raw id query', async () => {
      prisma.track.count.mockResolvedValue(1)
      prisma.queryRaw.mockResolvedValue([] as never)

      await readCsvExport(
        (await service.exportCsv({ status: 'deactivated', q: 'beat' }, 'staff-1')).stream,
      )

      const query = rawQuery(prisma)
      expect(query.strings.join(' ')).toContain('"deletedAt" IS NOT NULL')
      expect(query.values).toEqual(expect.arrayContaining(['%beat%']))
    })
  })
})
