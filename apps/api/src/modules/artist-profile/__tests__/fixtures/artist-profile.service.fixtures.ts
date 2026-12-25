import type { CacheService } from '@infra/cache/cache.service'
import type { StorageService } from '@infra/storage/storage.types'
import type { jest } from '@jest/globals'
import { makeCacheMock, makeStorageMock, type PrismaMock, prismaMock } from '@test/mocks'
import { ArtistProfileService } from '../../artist-profile.service'

/** The profile version every fixture record carries unless overridden. */
export const version = new Date('2026-10-29T10:00:00.000Z')

/** A profile row as `PROFILE_SELECT` returns it. */
export type ProfileRow = {
  id: string
  username: string
  email: string
  bio: string | null
  country: string | null
  socials: Record<string, string | null> | null
  avatar: string | null
  backgroundImage: string | null
  verified: boolean
  twoFactorEnabled: boolean
  emailVerifiedAt: Date | null
  locale: string
  updatedAt: Date
}

export const profileRecord = (overrides: Partial<ProfileRow> = {}): ProfileRow => ({
  id: 'artist-1',
  username: 'artist',
  email: 'artist@example.com',
  bio: null,
  country: null,
  socials: null,
  avatar: null,
  backgroundImage: null,
  verified: false,
  twoFactorEnabled: false,
  emailVerifiedAt: version,
  locale: 'en',
  updatedAt: version,
  ...overrides,
})

/** PNG magic bytes padded to the header length the image check reads. */
const PNG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0, 0, 0, 0, 0, 0, 0, 0])

/** An in-memory PNG upload; `size` is what Multer reports, independent of the buffer. */
export const pngUpload = (size = PNG.length) =>
  ({
    buffer: PNG,
    mimetype: 'image/png',
    size,
    fieldname: 'image',
  }) as unknown as Express.Multer.File

export type ProfileServiceHarness = {
  service: ArtistProfileService
  prisma: PrismaMock
  cache: jest.Mocked<CacheService>
  storage: jest.Mocked<StorageService>
}

/** A service over the shared Prisma mock, an always-missing cache and a mock storage. */
export const makeProfileService = (): ProfileServiceHarness => {
  const cache = makeCacheMock() as jest.Mocked<CacheService>
  const storage = makeStorageMock()
  const service = new ArtistProfileService(prismaMock, cache, storage)
  return { service, prisma: prismaMock, cache, storage }
}
