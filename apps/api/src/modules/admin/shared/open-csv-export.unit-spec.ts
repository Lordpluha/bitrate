import { beforeEach, describe, expect, it } from '@jest/globals'
import { type PrismaMock, prismaMock, resetPrismaMock } from '@test/mocks'
import { CSV_EXPORT_MAX_ROWS } from './csv-export'
import { openCsvExport } from './open-csv-export'

type Row = { id: string }

describe('openCsvExport', () => {
  let prisma: PrismaMock

  beforeEach(() => {
    resetPrismaMock()
    prisma = prismaMock
  })

  const open = (total: number) =>
    openCsvExport<Row>({
      prisma,
      resource: 'admin-users',
      staffId: 'staff-1',
      filters: {},
      columns: ['id'],
      total,
      fetchPage: async () => [],
    })

  it('is not truncated when the match count equals the row cap exactly', async () => {
    const result = await open(CSV_EXPORT_MAX_ROWS)

    expect(result).toMatchObject({ truncated: false, rowCount: CSV_EXPORT_MAX_ROWS })
    expect(prisma.auditLog.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        metadata: expect.objectContaining({ rowCount: CSV_EXPORT_MAX_ROWS, truncated: false }),
      }),
    })
  })

  it('is truncated and capped when more rows match than the cap', async () => {
    const result = await open(CSV_EXPORT_MAX_ROWS + 1)

    expect(result).toMatchObject({ truncated: true, rowCount: CSV_EXPORT_MAX_ROWS })
    expect(prisma.auditLog.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        metadata: expect.objectContaining({ rowCount: CSV_EXPORT_MAX_ROWS, truncated: true }),
      }),
    })
  })
})
