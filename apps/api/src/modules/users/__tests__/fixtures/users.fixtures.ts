import type { UserEntity } from '../../entities'

/** The build user value. */
export const buildUser = (overrides: Partial<UserEntity> = {}): UserEntity => ({
  id: 'user-1',
  username: 'user',
  email: 'user@example.com',
  password: 'hashed-password',
  avatar: null,
  description: null,
  createdAt: new Date(),
  updatedAt: new Date(),
  twoFactorSecret: null,
  twoFactorEnabled: false,
  emailVerifiedAt: new Date(),
  failedLoginAttempts: 0,
  lockedUntil: null,
  deletedAt: null,
  locale: 'en',
  selfDeletedAt: null,
  legalVersion: null,
  legalAcceptedAt: null,
  ...overrides,
})
