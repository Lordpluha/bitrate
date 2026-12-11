import { vi } from 'vitest'
import { ModerationReportRepository } from '@domain/moderation'
import { notStubbed } from '../not-stubbed'

/** `ModerationReportRepository` with every method a `vi.fn`; an unstubbed call throws, naming the method. */
export class StubReportRepository extends ModerationReportRepository {
  readonly listMock = vi.fn<ModerationReportRepository['list']>(
    notStubbed('ModerationReportRepository.list'),
  )
  readonly getByIdMock = vi.fn<ModerationReportRepository['getById']>(
    notStubbed('ModerationReportRepository.getById'),
  )
  readonly setStatusMock = vi.fn<ModerationReportRepository['setStatus']>(
    notStubbed('ModerationReportRepository.setStatus'),
  )
  readonly resolveManyMock = vi.fn<ModerationReportRepository['resolveMany']>(
    notStubbed('ModerationReportRepository.resolveMany'),
  )
  readonly dismissManyMock = vi.fn<ModerationReportRepository['dismissMany']>(
    notStubbed('ModerationReportRepository.dismissMany'),
  )

  override list(
    ...args: Parameters<ModerationReportRepository['list']>
  ): ReturnType<ModerationReportRepository['list']> {
    return this.listMock(...args)
  }

  override getById(
    ...args: Parameters<ModerationReportRepository['getById']>
  ): ReturnType<ModerationReportRepository['getById']> {
    return this.getByIdMock(...args)
  }

  override setStatus(
    ...args: Parameters<ModerationReportRepository['setStatus']>
  ): ReturnType<ModerationReportRepository['setStatus']> {
    return this.setStatusMock(...args)
  }

  override resolveMany(
    ...args: Parameters<ModerationReportRepository['resolveMany']>
  ): ReturnType<ModerationReportRepository['resolveMany']> {
    return this.resolveManyMock(...args)
  }

  override dismissMany(
    ...args: Parameters<ModerationReportRepository['dismissMany']>
  ): ReturnType<ModerationReportRepository['dismissMany']> {
    return this.dismissManyMock(...args)
  }
}
