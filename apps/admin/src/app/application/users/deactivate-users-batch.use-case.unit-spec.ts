import { TestBed } from '@angular/core/testing'
import { ActionNotAllowedError, type BatchResult } from '@domain/shared'
import { UserRepository } from '@domain/user'
import { StubUserRepository, user } from '@testing/user'
import { beforeEach, describe, expect, it } from 'vitest'
import { DeactivateUsersBatchUseCase } from './deactivate-users-batch.use-case'

const RESULT: BatchResult = { items: [], succeeded: 0, failed: 0 }

describe('DeactivateUsersBatchUseCase', () => {
  let users: StubUserRepository
  let useCase: DeactivateUsersBatchUseCase

  beforeEach(() => {
    users = new StubUserRepository()
    users.deactivateManyMock.mockResolvedValue(RESULT)
    TestBed.resetTestingModule()
    TestBed.configureTestingModule({
      providers: [{ provide: UserRepository, useValue: users }],
    })
    useCase = TestBed.inject(DeactivateUsersBatchUseCase)
  })

  it('sends every selected id in one request and returns the per-row result', async () => {
    const result = await useCase.execute([user({ id: 'a' }), user({ id: 'b' })])

    expect(users.deactivateManyMock).toHaveBeenCalledWith(['a', 'b'])
    expect(result).toBe(RESULT)
  })

  it('refuses a selection that includes an already deactivated listener', () => {
    const gone = user({ deactivatedAt: new Date('2026-09-02T00:00:00.000Z') })

    expect(() => useCase.execute([user({ id: 'a' }), gone])).toThrow(ActionNotAllowedError)
    expect(users.deactivateManyMock).not.toHaveBeenCalled()
  })

  it('refuses an empty selection and more than 100 rows', () => {
    expect(() => useCase.execute([])).toThrow(ActionNotAllowedError)
    const many = Array.from({ length: 101 }, (_, i) => user({ id: `u${i}` }))
    expect(() => useCase.execute(many)).toThrow(ActionNotAllowedError)
    expect(users.deactivateManyMock).not.toHaveBeenCalled()
  })

  it('accepts exactly 100 rows', async () => {
    const many = Array.from({ length: 100 }, (_, i) => user({ id: `u${i}` }))

    await expect(useCase.execute(many)).resolves.toBe(RESULT)
    expect(users.deactivateManyMock).toHaveBeenCalledWith(many.map(({ id }) => id))
  })
})
