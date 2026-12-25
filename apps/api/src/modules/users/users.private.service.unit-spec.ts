import { beforeEach, describe, expect, it } from '@jest/globals'
import { type PrismaMock, prismaMock, resetPrismaMock } from '@test/mocks'
import { buildUser } from './__tests__/fixtures/users.fixtures'
import { UsersPrivateService } from './users.private.service'

describe('UsersPrivateService', () => {
  let service: UsersPrivateService
  let prisma: PrismaMock

  beforeEach(() => {
    resetPrismaMock()
    prisma = prismaMock
    service = new UsersPrivateService(prisma)
  })

  it('findById should filter deletedAt', async () => {
    const user = buildUser()
    prisma.user.findFirst.mockResolvedValue(user)

    const result = await service.findById('user-1')

    expect(prisma.user.findFirst).toHaveBeenCalledWith({
      where: { id: 'user-1', deletedAt: null },
    })
    expect(result).toBe(user)
  })

  it('findById should resolve null for a soft-deleted user', async () => {
    prisma.user.findFirst.mockResolvedValue(null)

    const result = await service.findById('user-1')

    expect(result).toBeNull()
  })

  it('getByEmail should filter deletedAt', async () => {
    const user = buildUser()
    prisma.user.findFirst.mockResolvedValue(user)

    const result = await service.getByEmail('user@example.com')

    expect(prisma.user.findFirst).toHaveBeenCalledWith({
      where: { email: { equals: 'user@example.com', mode: 'insensitive' }, deletedAt: null },
    })
    expect(result).toBe(user)
  })

  it('getByEmail should resolve null for a soft-deleted account, same as a missing one', async () => {
    prisma.user.findFirst.mockResolvedValue(null)

    const result = await service.getByEmail('deleted@example.com')

    expect(result).toBeNull()
  })

  it('getSelfDeletedByEmail should match only accounts their owner deleted, case-insensitively', async () => {
    const user = buildUser()
    prisma.user.findFirst.mockResolvedValue(user)

    const result = await service.getSelfDeletedByEmail('User@Example.com')

    expect(prisma.user.findFirst).toHaveBeenCalledWith({
      where: {
        email: { equals: 'User@Example.com', mode: 'insensitive' },
        deletedAt: { not: null },
        selfDeletedAt: { not: null },
      },
    })
    expect(result).toBe(user)
  })

  it('getByUsername should filter deletedAt', async () => {
    const user = buildUser()
    prisma.user.findFirst.mockResolvedValue(user)

    const result = await service.getByUsername('user')

    expect(prisma.user.findFirst).toHaveBeenCalledWith({
      where: { username: 'user', deletedAt: null },
    })
    expect(result).toBe(user)
  })

  it('findAll should use pagination', async () => {
    const users = [buildUser()]
    prisma.user.findMany.mockResolvedValue(users)

    const result = await service.findAll({ username: 'user', page: 2, limit: 5 })

    expect(prisma.user.findMany).toHaveBeenCalledWith({
      where: { username: 'user' },
      skip: 5,
      take: 5,
    })
    expect(result).toBe(users)
  })

  it('create should call prisma', async () => {
    const created = buildUser()
    prisma.user.create.mockResolvedValue(created)

    const result = await service.create({
      username: 'user',
      email: 'user@example.com',
      password: 'hashed-password',
      avatar: null,
      description: null,
      updatedAt: created.updatedAt,
    })

    expect(prisma.user.create).toHaveBeenCalledWith({
      data: {
        username: 'user',
        email: 'user@example.com',
        password: 'hashed-password',
        avatar: null,
        description: null,
        updatedAt: created.updatedAt,
      },
    })
    expect(result).toBe(created)
  })

  it('updateById should call prisma', async () => {
    const updated = buildUser({ username: 'updated' })
    prisma.user.update.mockResolvedValue(updated)

    const result = await service.updateById('user-1', { username: 'updated' })

    expect(prisma.user.update).toHaveBeenCalledWith({
      where: { id: 'user-1' },
      data: { username: 'updated' },
    })
    expect(result).toBe(updated)
  })

  it('uploadAvatar should set avatar path', async () => {
    const updated = buildUser({ avatar: '/static/users/avatars/avatar.png' })
    prisma.user.update.mockResolvedValue(updated)

    const result = await service.uploadAvatar('user-1', 'avatar.png')

    expect(prisma.user.update).toHaveBeenCalledWith({
      where: { id: 'user-1' },
      data: { avatar: '/static/users/avatars/avatar.png' },
    })
    expect(result).toBe(updated)
  })
})
