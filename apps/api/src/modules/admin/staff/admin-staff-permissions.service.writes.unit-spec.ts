import { beforeEach, describe, expect, it } from '@jest/globals'
import { NotFoundException } from '@nestjs/common'
import type { Prisma } from '@prisma/client'
import { type PrismaMock, prismaMock, resetPrismaMock } from '@test/mocks'
import { type DeepMockProxy, mockDeep } from 'jest-mock-extended'
import { buildRawStaff, buildStaffWithRole } from './__tests__/fixtures/admin-staff.fixtures'
import { AdminStaffPermissionsService } from './admin-staff-permissions.service'
import { ADMIN_STAFF_SAFE_SELECT, ROLE_GRANT_SELECT, STAFF_ROLE_CHECK_SELECT } from './orm'

const ACTOR_ID = 'staff-actor-1'
const SUPPORT_ROLE = { builtIn: false, name: 'Support', permissions: ['users:read', 'tracks:read'] }
const ADMIN_ROLE = { builtIn: true, name: 'ADMIN', permissions: [] }

describe('AdminStaffPermissionsService writes', () => {
  let service: AdminStaffPermissionsService
  let prisma: PrismaMock
  let tx: DeepMockProxy<Prisma.TransactionClient>

  beforeEach(() => {
    resetPrismaMock()
    prisma = prismaMock
    tx = mockDeep<Prisma.TransactionClient>()
    prisma.$transaction.mockImplementation(async (callback: unknown) =>
      (callback as (client: Prisma.TransactionClient) => unknown)(tx),
    )
    tx.staff.update.mockResolvedValue(buildRawStaff() as never)
    service = new AdminStaffPermissionsService(prisma)
  })

  const holding = (role: { name: string; builtIn: boolean }) =>
    tx.staff.findFirst.mockResolvedValue(
      buildStaffWithRole({ id: 'staff-1', permissions: ['tracks:read'] }, role) as never,
    )

  describe('assignRole', () => {
    it('reads the active operator and the requested role, then writes the template', async () => {
      holding({ name: 'MODERATOR', builtIn: true })
      tx.role.findUnique.mockResolvedValue(SUPPORT_ROLE as never)
      const updated = buildRawStaff({ id: 'staff-1' })
      tx.staff.update.mockResolvedValue(updated as never)

      await expect(
        service.assignRole('staff-1', { roleId: 'role-support' } as never, ACTOR_ID),
      ).resolves.toBe(updated)

      expect(tx.staff.findFirst).toHaveBeenCalledWith({
        where: { id: 'staff-1', deletedAt: null },
        select: STAFF_ROLE_CHECK_SELECT,
      })
      expect(tx.role.findUnique).toHaveBeenCalledWith({
        where: { id: 'role-support' },
        select: ROLE_GRANT_SELECT,
      })
      expect(tx.staff.update).toHaveBeenCalledWith({
        where: { id: 'staff-1' },
        data: { roleId: 'role-support', permissions: ['tracks:read', 'users:read'] },
        select: ADMIN_STAFF_SAFE_SELECT,
      })
    })

    it('writes the override instead of the template when one is given', async () => {
      holding({ name: 'MODERATOR', builtIn: true })
      tx.role.findUnique.mockResolvedValue(SUPPORT_ROLE as never)

      await service.assignRole(
        'staff-1',
        { roleId: 'role-support', permissions: ['users:read'] } as never,
        ACTOR_ID,
      )

      expect(tx.staff.update).toHaveBeenCalledWith(
        expect.objectContaining({ data: { roleId: 'role-support', permissions: ['users:read'] } }),
      )
    })

    it('throws a 404 for an unknown role and writes nothing', async () => {
      holding({ name: 'MODERATOR', builtIn: true })
      tx.role.findUnique.mockResolvedValue(null)

      await expect(
        service.assignRole('staff-1', { roleId: 'role-gone' } as never, ACTOR_ID),
      ).rejects.toThrow(NotFoundException)
      expect(tx.staff.update).not.toHaveBeenCalled()
    })

    it('skips the last-admin check when the operator is not an ADMIN', async () => {
      holding({ name: 'MODERATOR', builtIn: true })
      tx.role.findUnique.mockResolvedValue(SUPPORT_ROLE as never)

      await service.assignRole('staff-1', { roleId: 'role-support' } as never, ACTOR_ID)

      expect(tx.staff.count).not.toHaveBeenCalled()
    })

    it('skips the last-admin check when an ADMIN stays an ADMIN', async () => {
      holding({ name: 'ADMIN', builtIn: true })
      tx.role.findUnique.mockResolvedValue(ADMIN_ROLE as never)

      await service.assignRole('staff-1', { roleId: 'role-admin' } as never, ACTOR_ID)

      expect(tx.staff.count).not.toHaveBeenCalled()
      expect(tx.staff.update).toHaveBeenCalledWith(
        expect.objectContaining({ data: { roleId: 'role-admin', permissions: [] } }),
      )
    })
  })

  describe('updatePermissions', () => {
    it('writes the normalised set to that operator and returns the safe row', async () => {
      holding({ name: 'MODERATOR', builtIn: true })
      const updated = buildRawStaff({ id: 'staff-1' })
      tx.staff.update.mockResolvedValue(updated as never)

      await expect(
        service.updatePermissions(
          'staff-1',
          { permissions: ['users:read', 'users:read'] } as never,
          ACTOR_ID,
        ),
      ).resolves.toBe(updated)

      expect(tx.staff.findFirst).toHaveBeenCalledWith({
        where: { id: 'staff-1', deletedAt: null },
        select: STAFF_ROLE_CHECK_SELECT,
      })
      expect(tx.staff.update).toHaveBeenCalledWith({
        where: { id: 'staff-1' },
        data: { permissions: ['users:read'] },
        select: ADMIN_STAFF_SAFE_SELECT,
      })
    })
  })
})
