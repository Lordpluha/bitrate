import type { StorageService } from '@infra/storage/storage.types'
import { beforeEach, describe, expect, it, jest } from '@jest/globals'
import { type PrismaMock, prismaMock, resetPrismaMock } from '@test/mocks'
import { buildUser } from './__tests__/fixtures/users.fixtures'
import { MAX_AVATAR_BYTES, UsersService } from './users.service'

const PNG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0])

const avatarFile = (overrides: Partial<Express.Multer.File> = {}) =>
  ({
    fieldname: 'avatar',
    mimetype: 'image/png',
    size: PNG.length,
    buffer: PNG,
    ...overrides,
  }) as Express.Multer.File

describe('UsersService.uploadAvatar lookups and limits', () => {
  let service: UsersService
  let prisma: PrismaMock
  let storage: jest.Mocked<StorageService>

  beforeEach(() => {
    resetPrismaMock()
    prisma = prismaMock
    storage = {
      upload: jest.fn().mockImplementation(async (key: unknown) => key as never),
      deleteObject: jest.fn().mockResolvedValue(undefined as never),
    } as unknown as jest.Mocked<StorageService>
    service = new UsersService(prisma, storage)
  })

  it("reads only the user's current avatar before replacing it", async () => {
    prisma.user.findUnique.mockResolvedValue({ avatar: null } as never)
    prisma.user.update.mockResolvedValue(buildUser())

    await service.uploadAvatar('user-1', avatarFile())

    expect(prisma.user.findUnique).toHaveBeenCalledWith({
      where: { id: 'user-1' },
      select: { avatar: true },
    })
  })

  it('rejects an avatar over the size limit without storing it', async () => {
    prisma.user.findUnique.mockResolvedValue({ avatar: null } as never)

    await expect(
      service.uploadAvatar('user-1', avatarFile({ size: MAX_AVATAR_BYTES + 1 })),
    ).rejects.toThrow('Image file is too large')

    expect(storage.upload).not.toHaveBeenCalled()
    expect(prisma.user.update).not.toHaveBeenCalled()
  })

  it('accepts an avatar exactly at the size limit', async () => {
    prisma.user.findUnique.mockResolvedValue({ avatar: null } as never)
    const updated = buildUser()
    prisma.user.update.mockResolvedValue(updated)

    await expect(
      service.uploadAvatar('user-1', avatarFile({ size: MAX_AVATAR_BYTES })),
    ).resolves.toBe(updated)
  })

  it('saves the new avatar when no previous user record is found', async () => {
    prisma.user.findUnique.mockResolvedValue(null)
    const updated = buildUser()
    prisma.user.update.mockResolvedValue(updated)

    await expect(service.uploadAvatar('user-1', avatarFile())).resolves.toBe(updated)
    expect(storage.deleteObject).not.toHaveBeenCalled()
  })
})
