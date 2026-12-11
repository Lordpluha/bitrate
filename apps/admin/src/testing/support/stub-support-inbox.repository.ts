import { vi } from 'vitest'
import { SupportInboxRepository } from '@domain/support'
import { notStubbed } from '../not-stubbed'

/** `SupportInboxRepository` with every method a `vi.fn`; an unstubbed call throws, naming the method. */
export class StubSupportInboxRepository extends SupportInboxRepository {
  readonly listMock = vi.fn<SupportInboxRepository['list']>(
    notStubbed('SupportInboxRepository.list'),
  )
  readonly getByIdMock = vi.fn<SupportInboxRepository['getById']>(
    notStubbed('SupportInboxRepository.getById'),
  )
  readonly replyMock = vi.fn<SupportInboxRepository['reply']>(
    notStubbed('SupportInboxRepository.reply'),
  )
  readonly resolveMock = vi.fn<SupportInboxRepository['resolve']>(
    notStubbed('SupportInboxRepository.resolve'),
  )

  override list(
    ...args: Parameters<SupportInboxRepository['list']>
  ): ReturnType<SupportInboxRepository['list']> {
    return this.listMock(...args)
  }

  override getById(
    ...args: Parameters<SupportInboxRepository['getById']>
  ): ReturnType<SupportInboxRepository['getById']> {
    return this.getByIdMock(...args)
  }

  override reply(
    ...args: Parameters<SupportInboxRepository['reply']>
  ): ReturnType<SupportInboxRepository['reply']> {
    return this.replyMock(...args)
  }

  override resolve(
    ...args: Parameters<SupportInboxRepository['resolve']>
  ): ReturnType<SupportInboxRepository['resolve']> {
    return this.resolveMock(...args)
  }
}
