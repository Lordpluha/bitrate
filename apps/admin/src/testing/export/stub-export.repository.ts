import { vi } from 'vitest'
import { ExportRepository } from '@domain/export'
import { notStubbed } from '../not-stubbed'

/** `ExportRepository` with every method a `vi.fn`; an unstubbed call throws, naming the method. */
export class StubExportRepository extends ExportRepository {
  readonly exportUsersMock = vi.fn<ExportRepository['exportUsers']>(
    notStubbed('ExportRepository.exportUsers'),
  )
  readonly exportArtistsMock = vi.fn<ExportRepository['exportArtists']>(
    notStubbed('ExportRepository.exportArtists'),
  )
  readonly exportTracksMock = vi.fn<ExportRepository['exportTracks']>(
    notStubbed('ExportRepository.exportTracks'),
  )
  readonly exportReportsMock = vi.fn<ExportRepository['exportReports']>(
    notStubbed('ExportRepository.exportReports'),
  )

  override exportUsers(
    ...args: Parameters<ExportRepository['exportUsers']>
  ): ReturnType<ExportRepository['exportUsers']> {
    return this.exportUsersMock(...args)
  }

  override exportArtists(
    ...args: Parameters<ExportRepository['exportArtists']>
  ): ReturnType<ExportRepository['exportArtists']> {
    return this.exportArtistsMock(...args)
  }

  override exportTracks(
    ...args: Parameters<ExportRepository['exportTracks']>
  ): ReturnType<ExportRepository['exportTracks']> {
    return this.exportTracksMock(...args)
  }

  override exportReports(
    ...args: Parameters<ExportRepository['exportReports']>
  ): ReturnType<ExportRepository['exportReports']> {
    return this.exportReportsMock(...args)
  }
}
