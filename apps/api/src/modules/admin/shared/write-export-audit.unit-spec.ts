import { beforeEach, describe, expect, it } from '@jest/globals'
import { type PrismaMock, prismaMock, resetPrismaMock } from '@test/mocks'
import { writeExportAudit } from './write-export-audit'

describe('writeExportAudit', () => {
  let prisma: PrismaMock

  beforeEach(() => {
    resetPrismaMock()
    prisma = prismaMock
  })

  it('records only the filters that were set, keeping falsy but defined values', async () => {
    await writeExportAudit({
      prisma,
      resource: 'admin-users',
      staffId: 'staff-1',
      filters: { search: 'ana', status: undefined, page: 0, deleted: false },
      rowCount: 3,
      truncated: false,
      auditContext: { requestId: 'req-1', ipAddress: '10.0.0.1' },
    })

    expect(prisma.auditLog.create).toHaveBeenCalledWith({
      data: {
        staffId: 'staff-1',
        action: 'admin-users.export',
        entityType: 'admin-users',
        entityId: null,
        ipAddress: '10.0.0.1',
        metadata: {
          filters: { search: 'ana', page: 0, deleted: false },
          rowCount: 3,
          truncated: false,
          requestId: 'req-1',
        },
      },
    })
  })
})
