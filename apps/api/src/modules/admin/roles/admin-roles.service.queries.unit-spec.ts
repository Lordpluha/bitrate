import { beforeEach, describe, expect, it } from '@jest/globals'
import { ConflictException } from '@nestjs/common'
import type { Prisma } from '@prisma/client'
import { type PrismaMock, prismaMock, resetPrismaMock } from '@test/mocks'
import { buildRole } from './__tests__/fixtures/admin-roles.fixtures'
import { AdminRolesService } from './admin-roles.service'
import { RoleNotFoundException } from './errors'

describe('AdminRolesService queries and removal', () => {
  let service: AdminRolesService
  let prisma: PrismaMock

  beforeEach(() => {
    resetPrismaMock()
    prisma = prismaMock
    service = new AdminRolesService(prisma)
  })

  it('findAll lists roles oldest first with id as the tie-breaker', async () => {
    prisma.role.findMany.mockResolvedValue([] as never)

    await service.findAll()

    expect(prisma.role.findMany).toHaveBeenCalledWith({
      orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
    })
  })

  it('findAll counts holders only for the listed role ids', async () => {
    const first = buildRole({ id: 'role-1' })
    const second = buildRole({ id: 'role-2', name: 'Editors' })
    prisma.role.findMany.mockResolvedValue([first, second] as never)
    prisma.queryRaw.mockResolvedValue([] as never)

    await service.findAll()

    const sql = prisma.queryRaw.mock.calls[0]?.[0] as Prisma.Sql
    expect(sql.values).toEqual(['role-1', 'role-2'])
  })

  it('findById looks the role up by its id', async () => {
    prisma.role.findFirst.mockResolvedValue(buildRole({ id: 'role-7' }) as never)
    prisma.queryRaw.mockResolvedValue([] as never)

    await service.findById('role-7')

    expect(prisma.role.findFirst).toHaveBeenCalledWith({ where: { id: 'role-7' } })
  })

  describe('create', () => {
    it('stores a missing description as null', async () => {
      prisma.role.findUnique.mockResolvedValue(null)

      await service.create({ name: 'Support', permissions: [] } as never)

      expect(prisma.role.findUnique).toHaveBeenCalledWith({ where: { name: 'Support' } })
      expect(prisma.role.create.mock.calls[0]?.[0]).toStrictEqual({
        data: { name: 'Support', description: null, builtIn: false, permissions: [] },
      })
    })

    it('keeps a provided description', async () => {
      prisma.role.findUnique.mockResolvedValue(null)

      await service.create({ name: 'Support', description: 'Help desk', permissions: [] } as never)

      expect(prisma.role.create).toHaveBeenCalledWith({
        data: expect.objectContaining({ description: 'Help desk' }),
      })
    })
  })

  describe('remove', () => {
    it('throws RoleNotFoundException when the role does not exist', async () => {
      prisma.role.findFirst.mockResolvedValue(null)

      await expect(service.remove('missing')).rejects.toThrow(RoleNotFoundException)
      expect(prisma.role.delete).not.toHaveBeenCalled()
    })

    it('counts active holders of that role and deletes it by id', async () => {
      const role = buildRole({ id: 'role-9' })
      prisma.role.findFirst.mockResolvedValue(role as never)
      prisma.staff.count.mockResolvedValue(0)
      prisma.role.delete.mockResolvedValue(role as never)

      await service.remove('role-9')

      expect(prisma.role.findFirst).toHaveBeenCalledWith({ where: { id: 'role-9' } })
      expect(prisma.staff.count).toHaveBeenCalledWith({
        where: { roleId: 'role-9', deletedAt: null },
      })
      expect(prisma.role.delete).toHaveBeenCalledWith({ where: { id: 'role-9' } })
    })
  })

  it('rejects a name taken by another role on create', async () => {
    prisma.role.findUnique.mockImplementation(((args: Prisma.RoleFindUniqueArgs) =>
      Promise.resolve(args.where.name === 'Taken' ? buildRole() : null)) as never)
    const created = buildRole({ id: 'role-new', name: 'Free' })
    prisma.role.create.mockResolvedValue(created as never)

    await expect(service.create({ name: 'Taken', permissions: [] } as never)).rejects.toThrow(
      ConflictException,
    )
    await expect(service.create({ name: 'Free', permissions: [] } as never)).resolves.toBe(created)
  })
})
