import { vi } from 'vitest'
import { PlaylistRepository } from '@domain/playlist'
import { notStubbed } from '../not-stubbed'

/** `PlaylistRepository` with every method a `vi.fn`; an unstubbed call throws, naming the method. */
export class StubPlaylistRepository extends PlaylistRepository {
  readonly listMock = vi.fn<PlaylistRepository['list']>(notStubbed('PlaylistRepository.list'))
  readonly getByIdMock = vi.fn<PlaylistRepository['getById']>(
    notStubbed('PlaylistRepository.getById'),
  )
  readonly setVisibilityMock = vi.fn<PlaylistRepository['setVisibility']>(
    notStubbed('PlaylistRepository.setVisibility'),
  )
  readonly takeDownMock = vi.fn<PlaylistRepository['takeDown']>(
    notStubbed('PlaylistRepository.takeDown'),
  )
  readonly restoreMock = vi.fn<PlaylistRepository['restore']>(
    notStubbed('PlaylistRepository.restore'),
  )

  override list(
    ...args: Parameters<PlaylistRepository['list']>
  ): ReturnType<PlaylistRepository['list']> {
    return this.listMock(...args)
  }

  override getById(
    ...args: Parameters<PlaylistRepository['getById']>
  ): ReturnType<PlaylistRepository['getById']> {
    return this.getByIdMock(...args)
  }

  override setVisibility(
    ...args: Parameters<PlaylistRepository['setVisibility']>
  ): ReturnType<PlaylistRepository['setVisibility']> {
    return this.setVisibilityMock(...args)
  }

  override takeDown(
    ...args: Parameters<PlaylistRepository['takeDown']>
  ): ReturnType<PlaylistRepository['takeDown']> {
    return this.takeDownMock(...args)
  }

  override restore(
    ...args: Parameters<PlaylistRepository['restore']>
  ): ReturnType<PlaylistRepository['restore']> {
    return this.restoreMock(...args)
  }
}
