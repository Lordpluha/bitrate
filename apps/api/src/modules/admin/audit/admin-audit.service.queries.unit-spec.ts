import { beforeEach, describe, expect, it } from '@jest/globals'
import { type PrismaMock, prismaMock, resetPrismaMock } from '@test/mocks'
import { buildAuditLog } from './__tests__/fixtures/admin-audit.fixtures'
import { AdminAuditService } from './admin-audit.service'

describe('AdminAuditService queries', () => {
  let service: AdminAuditService
  let prisma: PrismaMock

  beforeEach(() => {
    resetPrismaMock()
    prisma = prismaMock
    service = new AdminAuditService(prisma)
  })

  describe('findRecent', () => {
    it('returns the newest rows with an id tie-break, actors resolved', async () => {
      const row = buildAuditLog({ staffId: 'staff-1', userId: null })
      prisma.auditLog.findMany.mockResolvedValue([row] as never)
      prisma.staff.findMany.mockResolvedValue([{ id: 'staff-1', username: 'ops' }] as never)

      const result = await service.findRecent(5)

      expect(prisma.auditLog.findMany).toHaveBeenCalledWith({
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
        take: 5,
      })
      expect(result).toEqual([{ ...row, actorUsername: 'ops' }])
    })
  })

  describe('findAll', () => {
    it('skips the rows of earlier pages', async () => {
      prisma.auditLog.findMany.mockResolvedValue([] as never)
      prisma.auditLog.count.mockResolvedValue(0)

      await service.findAll({ page: 3, limit: 10 })

      expect(prisma.auditLog.findMany.mock.calls[0]?.[0]).toMatchObject({ skip: 20, take: 10 })
    })

    it('counts with the same filters it lists by', async () => {
      prisma.auditLog.findMany.mockResolvedValue([] as never)
      prisma.auditLog.count.mockResolvedValue(0)

      await service.findAll({ entityId: 'track-1' })

      expect(prisma.auditLog.count).toHaveBeenCalledWith({ where: { entityId: 'track-1' } })
    })

    it('looks up only the referenced staff and users, selecting id and username', async () => {
      prisma.auditLog.findMany.mockResolvedValue([
        buildAuditLog({ id: 'a-1', staffId: 'staff-1', userId: null }),
        buildAuditLog({ id: 'a-2', staffId: 'staff-1', userId: null }),
        buildAuditLog({ id: 'a-3', staffId: null, userId: 'user-1' }),
      ] as never)
      prisma.auditLog.count.mockResolvedValue(3)
      prisma.staff.findMany.mockResolvedValue([{ id: 'staff-1', username: 'ops' }] as never)
      prisma.user.findMany.mockResolvedValue([{ id: 'user-1', username: 'listener' }] as never)

      const result = await service.findAll({})

      expect(prisma.staff.findMany).toHaveBeenCalledWith({
        where: { id: { in: ['staff-1'] } },
        select: { id: true, username: true },
      })
      expect(prisma.user.findMany).toHaveBeenCalledWith({
        where: { id: { in: ['user-1'] } },
        select: { id: true, username: true },
      })
      expect(result.data.map((row) => row.actorUsername)).toEqual(['ops', 'ops', 'listener'])
    })
  })
})
