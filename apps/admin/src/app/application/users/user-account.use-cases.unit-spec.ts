import { TestBed } from '@angular/core/testing'
import {
  ActionNotAllowedError,
  type BatchResult,
  type Page,
  type TakeDownInput,
} from '@domain/shared'
import {
  type ListeningHistoryEntry,
  type User,
  type UserDetail,
  UserRepository,
} from '@domain/user'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { RestoreUserUseCase } from './restore-user.use-case'
import { RevokeUserSessionsUseCase } from './revoke-user-sessions.use-case'

const restore = vi.fn<(input: TakeDownInput) => Promise<void>>()
const revokeSessions = vi.fn<(input: TakeDownInput) => Promise<number>>()

class StubUserRepository extends UserRepository {
  override list(): Promise<Page<User>> {
    throw new Error('not used')
  }

  override getById(): Promise<UserDetail> {
    throw new Error('not used')
  }

  override deactivate(): Promise<void> {
    throw new Error('not used')
  }

  override deactivateMany(_ids: readonly string[]): Promise<BatchResult> {
    throw new Error('not used')
  }

  override purge(): Promise<void> {
    throw new Error('not used')
  }

  override restore(input: TakeDownInput): Promise<void> {
    return restore(input)
  }

  override revokeSessions(input: TakeDownInput): Promise<number> {
    return revokeSessions(input)
  }

  override listListeningHistory(): Promise<Page<ListeningHistoryEntry>> {
    throw new Error('not used')
  }
}

const ACTIVE: User = {
  id: '3f2504e0-4f89-41d3-9a0c-0305e82c3301',
  username: 'listener',
  email: 'listener@example.com',
  emailVerifiedAt: null,
  createdAt: new Date('2026-09-01T09:59:00.000Z'),
  deactivatedAt: null,
}

const DEACTIVATED: User = { ...ACTIVE, deactivatedAt: new Date('2026-09-02T00:00:00.000Z') }

describe('user account use cases', () => {
  beforeEach(() => {
    restore.mockReset().mockResolvedValue(undefined)
    revokeSessions.mockReset().mockResolvedValue(3)
    TestBed.resetTestingModule()
    TestBed.configureTestingModule({
      providers: [{ provide: UserRepository, useClass: StubUserRepository }],
    })
  })

  describe('RestoreUserUseCase', () => {
    it('restores a deactivated listener with the given reason', async () => {
      await TestBed.inject(RestoreUserUseCase).execute({ user: DEACTIVATED, reason: 'appeal' })

      expect(restore).toHaveBeenCalledWith({ id: DEACTIVATED.id, reason: 'appeal' })
    })

    it('refuses a listener who is not deactivated', async () => {
      await expect(TestBed.inject(RestoreUserUseCase).execute({ user: ACTIVE })).rejects.toThrow(
        new ActionNotAllowedError('listener is not deactivated.'),
      )
      expect(restore).not.toHaveBeenCalled()
    })
  })

  describe('RevokeUserSessionsUseCase', () => {
    it('revokes the sessions of an active listener and returns how many', async () => {
      await expect(
        TestBed.inject(RevokeUserSessionsUseCase).execute({ user: ACTIVE, reason: 'leak' }),
      ).resolves.toBe(3)
      expect(revokeSessions).toHaveBeenCalledWith({ id: ACTIVE.id, reason: 'leak' })
    })

    it('refuses a listener who is already deactivated', async () => {
      await expect(
        TestBed.inject(RevokeUserSessionsUseCase).execute({ user: DEACTIVATED }),
      ).rejects.toThrow(
        new ActionNotAllowedError('listener is deactivated; sessions were already revoked.'),
      )
      expect(revokeSessions).not.toHaveBeenCalled()
    })
  })
})
