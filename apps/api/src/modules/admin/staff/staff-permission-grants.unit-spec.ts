import { beforeEach, describe, expect, it } from '@jest/globals'
import type { Prisma } from '@prisma/client'
import { type DeepMockProxy, mockDeep } from 'jest-mock-extended'
import { LastAdminException } from './errors'
import {
  assertNotLastActiveAdmin,
  isBuiltInAdmin,
  resolveGrantedPermissions,
  writePermissionAuditRow,
} from './staff-permission-grants'

describe('staff-permission-grants', () => {
  let tx: DeepMockProxy<Prisma.TransactionClient>

  beforeEach(() => {
    tx = mockDeep<Prisma.TransactionClient>()
  })

  describe('isBuiltInAdmin', () => {
    it('is true only for the built-in role named ADMIN', () => {
      expect(isBuiltInAdmin({ name: 'ADMIN', builtIn: true })).toBe(true)
      expect(isBuiltInAdmin({ name: 'ADMIN', builtIn: false })).toBe(false)
      expect(isBuiltInAdmin({ name: 'MODERATOR', builtIn: true })).toBe(false)
    })
  })

  describe('resolveGrantedPermissions', () => {
    it('grants nothing to the built-in ADMIN, even with an override and a template', () => {
      expect(
        resolveGrantedPermissions({
          isSuperAdmin: true,
          override: ['users:read'],
          template: ['tracks:read'],
        }),
      ).toEqual([])
    })

    it('grants the normalised override instead of the template', () => {
      expect(
        resolveGrantedPermissions({
          isSuperAdmin: false,
          override: ['users:read', 'users:read'],
          template: ['tracks:read'],
        }),
      ).toEqual(['users:read'])
    })

    it('grants the normalised template when there is no override', () => {
      expect(
        resolveGrantedPermissions({
          isSuperAdmin: false,
          override: undefined,
          template: ['tracks:read', 'tracks:read'],
        }),
      ).toEqual(['tracks:read'])
    })
  })

  describe('assertNotLastActiveAdmin', () => {
    it('counts the other active built-in ADMIN operators', async () => {
      tx.staff.count.mockResolvedValue(2)

      await expect(assertNotLastActiveAdmin(tx, 'staff-1')).resolves.toBeUndefined()

      expect(tx.staff.count).toHaveBeenCalledWith({
        where: {
          role: { name: 'ADMIN', builtIn: true },
          deletedAt: null,
          id: { not: 'staff-1' },
        },
      })
    })

    it('throws LastAdminException when no other active ADMIN remains', async () => {
      tx.staff.count.mockResolvedValue(0)

      await expect(assertNotLastActiveAdmin(tx, 'staff-1')).rejects.toThrow(LastAdminException)
    })
  })

  describe('writePermissionAuditRow', () => {
    it('records only the permissions that were added and removed', async () => {
      await writePermissionAuditRow(tx, {
        actorStaffId: 'actor-1',
        targetStaffId: 'staff-1',
        before: ['users:read', 'tracks:read'],
        after: ['tracks:read', 'releases:read'],
        roleId: 'role-1',
        source: 'assignment',
      })

      expect(tx.auditLog.create).toHaveBeenCalledWith({
        data: {
          staffId: 'actor-1',
          action: 'admin-staff.permissionsChanged',
          entityType: 'admin-staff',
          entityId: 'staff-1',
          metadata: {
            before: ['users:read', 'tracks:read'],
            after: ['tracks:read', 'releases:read'],
            added: ['releases:read'],
            removed: ['users:read'],
            roleId: 'role-1',
            source: 'assignment',
          },
        },
      })
    })

    it('omits roleId when the change has no role', async () => {
      await writePermissionAuditRow(tx, {
        actorStaffId: 'actor-1',
        targetStaffId: 'staff-1',
        before: [],
        after: ['users:read'],
        source: 'manual',
      })

      const metadata = tx.auditLog.create.mock.calls[0]?.[0].data.metadata
      expect(metadata).toEqual({
        before: [],
        after: ['users:read'],
        added: ['users:read'],
        removed: [],
        source: 'manual',
      })
    })
  })
})
