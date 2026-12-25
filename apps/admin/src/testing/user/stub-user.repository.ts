import { vi } from 'vitest'
import { UserRepository } from '@domain/user'
import { notStubbed } from '../not-stubbed'

/** `UserRepository` with every method a `vi.fn`; an unstubbed call throws, naming the method. */
export class StubUserRepository extends UserRepository {
  readonly listMock = vi.fn<UserRepository['list']>(notStubbed('UserRepository.list'))
  readonly getByIdMock = vi.fn<UserRepository['getById']>(notStubbed('UserRepository.getById'))
  readonly deactivateMock = vi.fn<UserRepository['deactivate']>(
    notStubbed('UserRepository.deactivate'),
  )
  readonly deactivateManyMock = vi.fn<UserRepository['deactivateMany']>(
    notStubbed('UserRepository.deactivateMany'),
  )
  readonly restoreMock = vi.fn<UserRepository['restore']>(notStubbed('UserRepository.restore'))
  readonly purgeMock = vi.fn<UserRepository['purge']>(notStubbed('UserRepository.purge'))
  readonly revokeSessionsMock = vi.fn<UserRepository['revokeSessions']>(
    notStubbed('UserRepository.revokeSessions'),
  )
  readonly listListeningHistoryMock = vi.fn<UserRepository['listListeningHistory']>(
    notStubbed('UserRepository.listListeningHistory'),
  )

  override list(...args: Parameters<UserRepository['list']>): ReturnType<UserRepository['list']> {
    return this.listMock(...args)
  }

  override getById(
    ...args: Parameters<UserRepository['getById']>
  ): ReturnType<UserRepository['getById']> {
    return this.getByIdMock(...args)
  }

  override deactivate(
    ...args: Parameters<UserRepository['deactivate']>
  ): ReturnType<UserRepository['deactivate']> {
    return this.deactivateMock(...args)
  }

  override deactivateMany(
    ...args: Parameters<UserRepository['deactivateMany']>
  ): ReturnType<UserRepository['deactivateMany']> {
    return this.deactivateManyMock(...args)
  }

  override restore(
    ...args: Parameters<UserRepository['restore']>
  ): ReturnType<UserRepository['restore']> {
    return this.restoreMock(...args)
  }

  override purge(
    ...args: Parameters<UserRepository['purge']>
  ): ReturnType<UserRepository['purge']> {
    return this.purgeMock(...args)
  }

  override revokeSessions(
    ...args: Parameters<UserRepository['revokeSessions']>
  ): ReturnType<UserRepository['revokeSessions']> {
    return this.revokeSessionsMock(...args)
  }

  override listListeningHistory(
    ...args: Parameters<UserRepository['listListeningHistory']>
  ): ReturnType<UserRepository['listListeningHistory']> {
    return this.listListeningHistoryMock(...args)
  }
}
