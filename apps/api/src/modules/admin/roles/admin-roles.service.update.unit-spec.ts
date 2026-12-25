import { beforeEach, describe, expect, it } from '@jest/globals'
import { ConflictException } from '@nestjs/common'
import type { Prisma } from '@prisma/client'
import { type PrismaMock, prismaMock, resetPrismaMock } from '@test/mocks'
import { type DeepMockProxy, mockDeep } from 'jest-mock-extended'
import { buildModeratorRole, buildRole } from './__tests__/fixtures/admin-roles.fixtures'
import { AdminRolesService } from './admin-roles.service'
import { RoleNotFoundException } from './errors'

const ACTOR_ID = 'staff-actor-1'

describe('AdminRolesService.update', () => {
  let service: AdminRolesService
  let prisma: PrismaMock
  let transaction: DeepMockProxy<Prisma.TransactionClient>

  const updateArgs = (): unknown => transaction.role.update.mock.calls[0]?.[0]

  beforeEach(() => {
    resetPrismaMock()
    prisma = prismaMock
    transaction = mockDeep<Prisma.TransactionClient>()
    prisma.$transaction.mockImplementation(async (callback: unknown) =>
      (callback as (client: Prisma.TransactionClient) => unknown)(transaction),
    )
    prisma.role.findUnique.mockImplementation(((args: Prisma.RoleFindUniqueArgs) =>
      Promise.resolve(args.where.name === 'Taken' ? buildRole({ id: 'other' }) : null)) as never)
    service = new AdminRolesService(prisma)
  })

  it('throws RoleNotFoundException when the role does not exist', async () => {
    prisma.role.findFirst.mockResolvedValue(null)

    await expect(service.update('missing', {} as never, ACTOR_ID)).rejects.toThrow(
      RoleNotFoundException,
    )
    expect(transaction.role.update).not.toHaveBeenCalled()
  })

  it('looks the role up and updates it by id', async () => {
    prisma.role.findFirst.mockResolvedValue(buildRole({ id: 'role-5' }) as never)

    await service.update('role-5', { description: 'x' } as never, ACTOR_ID)

    expect(prisma.role.findFirst).toHaveBeenCalledWith({ where: { id: 'role-5' } })
    expect(updateArgs()).toStrictEqual({ where: { id: 'role-5' }, data: { description: 'x' } })
  })

  it('writes only the description, without an audit row or name check', async () => {
    prisma.role.findFirst.mockResolvedValue(buildRole() as never)

    await service.update('role-1', { description: 'New text' } as never, ACTOR_ID)

    expect(updateArgs()).toStrictEqual({
      where: { id: 'role-1' },
      data: { description: 'New text' },
    })
    expect(prisma.role.findUnique).not.toHaveBeenCalled()
    expect(transaction.auditLog.create).not.toHaveBeenCalled()
  })

  it('clears the description when it is set to null', async () => {
    prisma.role.findFirst.mockResolvedValue(buildRole({ description: 'Old' }) as never)

    await service.update('role-1', { description: null } as never, ACTOR_ID)

    expect(updateArgs()).toStrictEqual({ where: { id: 'role-1' }, data: { description: null } })
  })

  it('writes the name, description and normalised permissions together', async () => {
    prisma.role.findFirst.mockResolvedValue(buildRole() as never)

    await service.update(
      'role-1',
      {
        name: 'Renamed',
        description: 'Desc',
        permissions: ['users:read', 'tracks:read', 'users:read'],
      } as never,
      ACTOR_ID,
    )

    expect(updateArgs()).toStrictEqual({
      where: { id: 'role-1' },
      data: { name: 'Renamed', description: 'Desc', permissions: ['tracks:read', 'users:read'] },
    })
    expect(prisma.role.findUnique).toHaveBeenCalledWith({ where: { name: 'Renamed' } })
  })

  it('writes only the permissions when nothing else changes', async () => {
    prisma.role.findFirst.mockResolvedValue(buildRole() as never)

    await service.update('role-1', { permissions: [] } as never, ACTOR_ID)

    expect(updateArgs()).toStrictEqual({ where: { id: 'role-1' }, data: { permissions: [] } })
    expect(transaction.auditLog.create).toHaveBeenCalledTimes(1)
  })

  it('rejects renaming to a name another role already uses', async () => {
    prisma.role.findFirst.mockResolvedValue(buildRole({ name: 'Support' }) as never)

    await expect(service.update('role-1', { name: 'Taken' } as never, ACTOR_ID)).rejects.toThrow(
      ConflictException,
    )
    expect(transaction.role.update).not.toHaveBeenCalled()
  })

  it('accepts the unchanged name without checking availability', async () => {
    prisma.role.findFirst.mockResolvedValue(buildRole({ name: 'Taken' }) as never)

    await service.update('role-1', { name: 'Taken' } as never, ACTOR_ID)

    expect(prisma.role.findUnique).not.toHaveBeenCalled()
    expect(updateArgs()).toStrictEqual({ where: { id: 'role-1' }, data: { name: 'Taken' } })
  })

  it('lets a built-in role keep its own name', async () => {
    const moderator = buildModeratorRole()
    prisma.role.findFirst.mockResolvedValue(moderator as never)

    await service.update(moderator.id, { name: moderator.name } as never, ACTOR_ID)

    expect(updateArgs()).toStrictEqual({
      where: { id: moderator.id },
      data: { name: moderator.name },
    })
  })
})
