import { TestBed } from '@angular/core/testing'
import {
  ActionNotAllowedError,
  type BatchResult,
  type Page,
  type TakeDownInput,
} from '@domain/shared'
import {
  type ListeningHistoryEntry,
  type ListUsersQuery,
  type User,
  type UserDetail,
  UserRepository,
} from '@domain/user'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { DeactivateUserUseCase } from './deactivate-user.use-case'
import { GetUserStatsUseCase } from './get-user-stats.use-case'

const list = vi.fn<(query: ListUsersQuery) => Promise<Page<User>>>()
const deactivate = vi.fn<(input: TakeDownInput) => Promise<void>>()

class StubUserRepository extends UserRepository {
  override list(query: ListUsersQuery): Promise<Page<User>> {
    return list(query)
  }

  override getById(_id: string): Promise<UserDetail> {
    throw new Error('not used')
  }

  override deactivate(input: TakeDownInput): Promise<void> {
    return deactivate(input)
  }

  override deactivateMany(_ids: readonly string[]): Promise<BatchResult> {
    throw new Error('not used')
  }

  override purge(): Promise<void> {
    throw new Error('not used')
  }

  override restore(): Promise<void> {
    throw new Error('not used')
  }

  override revokeSessions(): Promise<number> {
    throw new Error('not used')
  }

  override listListeningHistory(): Promise<Page<ListeningHistoryEntry>> {
    throw new Error('not used')
  }
}

const USER: User = {
  id: '3f2504e0-4f89-41d3-9a0c-0305e82c3301',
  username: 'listener',
  email: 'listener@example.com',
  emailVerifiedAt: null,
  createdAt: new Date('2026-09-01T09:59:00.000Z'),
  deactivatedAt: null,
}

describe('user use cases', () => {
  beforeEach(() => {
    list.mockReset()
    deactivate.mockReset()
    TestBed.resetTestingModule()
    TestBed.configureTestingModule({
      providers: [{ provide: UserRepository, useClass: StubUserRepository }],
    })
  })

  describe('DeactivateUserUseCase', () => {
    it('deactivates an active listener with the given reason', async () => {
      deactivate.mockResolvedValue(undefined)

      await TestBed.inject(DeactivateUserUseCase).execute({ user: USER, reason: 'spam' })

      expect(deactivate).toHaveBeenCalledWith({ id: USER.id, reason: 'spam' })
    })

    it('refuses a listener who is already deactivated', async () => {
      const gone: User = { ...USER, deactivatedAt: new Date('2026-09-02T00:00:00.000Z') }

      await expect(TestBed.inject(DeactivateUserUseCase).execute({ user: gone })).rejects.toThrow(
        new ActionNotAllowedError('listener is already deactivated.'),
      )
      expect(deactivate).not.toHaveBeenCalled()
    })
  })

  describe('GetUserStatsUseCase', () => {
    it('counts active and deactivated listeners from the list totals', async () => {
      list.mockImplementation(({ filter }) =>
        Promise.resolve({
          items: [],
          total: filter.status === 'active' ? 120 : 4,
          page: 1,
          limit: 1,
        }),
      )

      await expect(TestBed.inject(GetUserStatsUseCase).execute()).resolves.toEqual({
        live: 120,
        takenDown: 4,
      })
      expect(list).toHaveBeenCalledTimes(2)
    })
  })
})
