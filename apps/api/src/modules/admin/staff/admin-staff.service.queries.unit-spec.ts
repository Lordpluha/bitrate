import { beforeEach, describe, expect, it } from '@jest/globals'
import type { TokenService } from '@modules/tokens/token.service'
import { ConflictException } from '@nestjs/common'
import type { Prisma } from '@prisma/client'
import { type PrismaMock, prismaMock, resetPrismaMock } from '@test/mocks'
import { type DeepMockProxy, mockDeep } from 'jest-mock-extended'
import { buildAdminStaff, buildStaffWithRole } from './__tests__/fixtures/admin-staff.fixtures'
import { AdminStaffService } from './admin-staff.service'
import { StaffNotFoundException } from './errors'
import { ADMIN_STAFF_SAFE_SELECT, ROLE_GRANT_SELECT, STAFF_ROLE_CHECK_SELECT } from './orm'

const ACTOR_ID = 'staff-actor-1'
const DTO = {
  email: 'new@bitrate.app',
  username: 'newop',
  password: 'a-strong-password-12',
  roleId: 'role-support',
}
const SUPPORT_ROLE = { builtIn: false, name: 'Support', permissions: ['tracks:read'] }

describe('AdminStaffService queries', () => {
  let service: AdminStaffService
  let prisma: PrismaMock
  let tx: DeepMockProxy<Prisma.TransactionClient>

  beforeEach(() => {
    resetPrismaMock()
    prisma = prismaMock
    const token = mockDeep<TokenService>()
    token.hashPassword.mockResolvedValue('hashed-password')
    tx = mockDeep<Prisma.TransactionClient>()
    prisma.$transaction.mockImplementation(async (callback: unknown) =>
      (callback as (client: Prisma.TransactionClient) => unknown)(tx),
    )
    service = new AdminStaffService(prisma, token)
  })

  describe('findAll', () => {
    it('pages active operators and counts the same set', async () => {
      const data = [buildAdminStaff()]
      prisma.staff.findMany.mockResolvedValue(data as never)
      prisma.staff.count.mockResolvedValue(41)

      await expect(service.findAll({ page: 3, limit: 20 })).resolves.toEqual({
        data,
        total: 41,
        page: 3,
        limit: 20,
      })

      expect(prisma.staff.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { deletedAt: null },
          select: ADMIN_STAFF_SAFE_SELECT,
          skip: 40,
          take: 20,
        }),
      )
      expect(prisma.staff.count).toHaveBeenCalledWith({ where: { deletedAt: null } })
    })
  })

  describe('findById', () => {
    it('returns the active operator with the safe projection', async () => {
      const staff = buildAdminStaff({ id: 'staff-1' })
      prisma.staff.findFirst.mockResolvedValue(staff as never)

      await expect(service.findById('staff-1')).resolves.toBe(staff)
      expect(prisma.staff.findFirst).toHaveBeenCalledWith({
        where: { id: 'staff-1', deletedAt: null },
        select: ADMIN_STAFF_SAFE_SELECT,
      })
    })

    it('throws StaffNotFoundException for a missing or deactivated operator', async () => {
      prisma.staff.findFirst.mockResolvedValue(null)

      await expect(service.findById('gone')).rejects.toThrow(StaffNotFoundException)
    })
  })

  describe('create', () => {
    beforeEach(() => {
      prisma.role.findUnique.mockResolvedValue(SUPPORT_ROLE as never)
    })

    it('reads the requested role and checks the username exactly', async () => {
      tx.staff.create.mockResolvedValue(buildAdminStaff() as never)

      await service.create(DTO as never, ACTOR_ID)

      expect(prisma.role.findUnique).toHaveBeenCalledWith({
        where: { id: 'role-support' },
        select: ROLE_GRANT_SELECT,
      })
      expect(prisma.staff.findUnique).toHaveBeenCalledWith({
        where: { username: 'newop' },
        select: { id: true },
      })
    })

    it('throws ConflictException for a taken username and inserts nothing', async () => {
      prisma.staff.findUnique.mockResolvedValue({ id: 'other' } as never)

      await expect(service.create(DTO as never, ACTOR_ID)).rejects.toThrow(
        new ConflictException('Username "newop" is already in use'),
      )
      expect(tx.staff.create).not.toHaveBeenCalled()
    })

    it('rethrows an insert failure that is not a unique violation unchanged', async () => {
      const failure = new Error('connection lost')
      tx.staff.create.mockRejectedValue(failure)

      await expect(service.create(DTO as never, ACTOR_ID)).rejects.toBe(failure)
    })
  })

  describe('softDelete', () => {
    it('looks up the active operator and skips the last-admin check for a non-ADMIN', async () => {
      tx.staff.findFirst.mockResolvedValue(
        buildStaffWithRole({ id: 'staff-1' }, { name: 'MODERATOR', builtIn: true }) as never,
      )

      await service.softDelete('staff-1')

      expect(tx.staff.findFirst).toHaveBeenCalledWith({
        where: { id: 'staff-1', deletedAt: null },
        select: STAFF_ROLE_CHECK_SELECT,
      })
      expect(tx.staff.count).not.toHaveBeenCalled()
    })
  })
})
