import { vi } from 'vitest'
import { AlbumRepository } from '@domain/album'
import { notStubbed } from '../not-stubbed'

/** `AlbumRepository` with every method a `vi.fn`; an unstubbed call throws, naming the method. */
export class StubAlbumRepository extends AlbumRepository {
  readonly listMock = vi.fn<AlbumRepository['list']>(notStubbed('AlbumRepository.list'))
  readonly getByIdMock = vi.fn<AlbumRepository['getById']>(notStubbed('AlbumRepository.getById'))
  readonly takeDownMock = vi.fn<AlbumRepository['takeDown']>(notStubbed('AlbumRepository.takeDown'))
  readonly restoreMock = vi.fn<AlbumRepository['restore']>(notStubbed('AlbumRepository.restore'))

  override list(...args: Parameters<AlbumRepository['list']>): ReturnType<AlbumRepository['list']> {
    return this.listMock(...args)
  }

  override getById(
    ...args: Parameters<AlbumRepository['getById']>
  ): ReturnType<AlbumRepository['getById']> {
    return this.getByIdMock(...args)
  }

  override takeDown(
    ...args: Parameters<AlbumRepository['takeDown']>
  ): ReturnType<AlbumRepository['takeDown']> {
    return this.takeDownMock(...args)
  }

  override restore(
    ...args: Parameters<AlbumRepository['restore']>
  ): ReturnType<AlbumRepository['restore']> {
    return this.restoreMock(...args)
  }
}
