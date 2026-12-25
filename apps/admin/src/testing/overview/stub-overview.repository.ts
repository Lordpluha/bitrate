import { vi } from 'vitest'
import { OverviewRepository } from '@domain/overview'
import { notStubbed } from '../not-stubbed'

/** `OverviewRepository` with every method a `vi.fn`; an unstubbed call throws, naming the method. */
export class StubOverviewRepository extends OverviewRepository {
  readonly getMock = vi.fn<OverviewRepository['get']>(notStubbed('OverviewRepository.get'))
  readonly getSeriesMock = vi.fn<OverviewRepository['getSeries']>(
    notStubbed('OverviewRepository.getSeries'),
  )
  readonly getReportsByTypeMock = vi.fn<OverviewRepository['getReportsByType']>(
    notStubbed('OverviewRepository.getReportsByType'),
  )

  override get(
    ...args: Parameters<OverviewRepository['get']>
  ): ReturnType<OverviewRepository['get']> {
    return this.getMock(...args)
  }

  override getSeries(
    ...args: Parameters<OverviewRepository['getSeries']>
  ): ReturnType<OverviewRepository['getSeries']> {
    return this.getSeriesMock(...args)
  }

  override getReportsByType(
    ...args: Parameters<OverviewRepository['getReportsByType']>
  ): ReturnType<OverviewRepository['getReportsByType']> {
    return this.getReportsByTypeMock(...args)
  }
}
