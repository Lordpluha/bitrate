import { TestBed } from '@angular/core/testing'
import { type BatchResult, DEFAULT_PAGE_SIZE, type Page, type TakeDownInput } from '@domain/shared'
import {
  type ListeningHistoryEntry,
  type ListUsersQuery,
  type User,
  type UserDetail,
  UserRepository,
} from '@domain/user'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { GetUserUseCase } from './get-user.use-case'
import { ListUsersUseCase } from './list-users.use-case'
import { PurgeUserUseCase } from './purge-user.use-case'

const list = vi.fn<(query: ListUsersQuery) => Promise<Page<User>>>()
const getById = vi.fn<(id: string) => Promise<UserDetail>>()
const purge = vi.fn<(input: TakeDownInput) => Promise<void>>()

class StubUserRepository extends UserRepository {
  override list(query: ListUsersQuery): Promise<Page<User>> {
    return list(query)
  }

  override getById(id: string): Promise<UserDetail> {
    return getById(id)
  }

  override deactivate(): Promise<void> {
    throw new Error('not used')
  }

  override deactivateMany(_ids: readonly string[]): Promise<BatchResult> {
    throw new Error('not used')
  }

  override purge(input: TakeDownInput): Promise<void> {
    return purge(input)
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

const PAGE: Page<User> = { items: [USER], total: 1, page: 2, limit: DEFAULT_PAGE_SIZE }

describe('user query use cases', () => {
  beforeEach(() => {
    list.mockReset().mockResolvedValue(PAGE)
    getById.mockReset()
    purge.mockReset().mockResolvedValue(undefined)
    TestBed.resetTestingModule()
    TestBed.configureTestingModule({
      providers: [{ provide: UserRepository, useClass: StubUserRepository }],
    })
  })

  describe('GetUserUseCase', () => {
    it('resolves the listener the repository returns for the id', async () => {
      const detail: UserDetail = {
        ...USER,
        counts: {
          playlists: 1,
          likedTracks: 2,
          listeningHistory: 3,
          reportsFiled: 0,
          activeSessions: 1,
        },
      }
      getById.mockResolvedValue(detail)

      await expect(TestBed.inject(GetUserUseCase).execute(USER.id)).resolves.toBe(detail)
      expect(getById).toHaveBeenCalledWith(USER.id)
    })
  })

  describe('ListUsersUseCase', () => {
    it('asks for the page with the default page size and the given filter', async () => {
      const filter = { query: 'list', status: 'active' as const }

      await expect(TestBed.inject(ListUsersUseCase).execute({ page: 2, filter })).resolves.toBe(
        PAGE,
      )
      expect(list).toHaveBeenCalledWith({ page: 2, limit: DEFAULT_PAGE_SIZE, filter })
    })

    it('sends an empty filter when none is given', async () => {
      await TestBed.inject(ListUsersUseCase).execute({ page: 1 })

      expect(list).toHaveBeenCalledWith({ page: 1, limit: DEFAULT_PAGE_SIZE, filter: {} })
    })
  })

  describe('PurgeUserUseCase', () => {
    it('purges the listener with the given input', async () => {
      const input: TakeDownInput = { id: USER.id, reason: 'gdpr request' }

      await expect(TestBed.inject(PurgeUserUseCase).execute(input)).resolves.toBeUndefined()
      expect(purge).toHaveBeenCalledWith(input)
    })
  })
})
