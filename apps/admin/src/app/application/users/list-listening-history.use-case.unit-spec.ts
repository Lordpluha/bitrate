import { TestBed } from '@angular/core/testing'
import { beforeEach, describe, expect, it } from 'vitest'
import type { Page } from '@domain/shared'
import { type ListeningHistoryEntry, UserRepository } from '@domain/user'
import { StubUserRepository } from '@testing/user'
import { ListListeningHistoryUseCase } from './list-listening-history.use-case'

let users: StubUserRepository

function page(): Page<ListeningHistoryEntry> {
  return {
    items: [
      {
        id: 'a1b2c3d4-4f89-41d3-9a0c-0305e82c3301',
        listenedAt: new Date('2026-09-17T12:00:00.000Z'),
        trackId: 'a1b2c3d4-4f89-41d3-9a0c-0305e82c3302',
        trackTitle: 'Test Track',
        artistUsername: 'dj-test',
      },
    ],
    total: 1,
    page: 1,
    limit: 10,
  }
}

function create(): ListListeningHistoryUseCase {
  TestBed.resetTestingModule()
  TestBed.configureTestingModule({
    providers: [{ provide: UserRepository, useValue: users }],
  })

  return TestBed.inject(ListListeningHistoryUseCase)
}

describe('ListListeningHistoryUseCase', () => {
  beforeEach(() => {
    users = new StubUserRepository()
  })

  it('passes the listener id and page through to the repository', async () => {
    const result = page()
    users.listListeningHistoryMock.mockResolvedValue(result)

    const response = await create().execute({
      userId: 'a1b2c3d4-4f89-41d3-9a0c-0305e82c3301',
      page: 2,
    })

    expect(users.listListeningHistoryMock).toHaveBeenCalledWith(
      'a1b2c3d4-4f89-41d3-9a0c-0305e82c3301',
      2,
    )
    expect(response).toBe(result)
  })

  it('propagates a repository rejection instead of swallowing it', async () => {
    users.listListeningHistoryMock.mockRejectedValue(new Error('network down'))

    await expect(create().execute({ userId: 'id', page: 1 })).rejects.toThrow('network down')
  })
})
