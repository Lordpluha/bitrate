import { vi } from 'vitest'
import { GenreRepository } from '@domain/genre'
import { notStubbed } from '../not-stubbed'

/** `GenreRepository` with every method a `vi.fn`; an unstubbed call throws, naming the method. */
export class StubGenreRepository extends GenreRepository {
  readonly listMock = vi.fn<GenreRepository['list']>(notStubbed('GenreRepository.list'))
  readonly getMock = vi.fn<GenreRepository['get']>(notStubbed('GenreRepository.get'))
  readonly createMock = vi.fn<GenreRepository['create']>(notStubbed('GenreRepository.create'))
  readonly updateMock = vi.fn<GenreRepository['update']>(notStubbed('GenreRepository.update'))
  readonly deleteMock = vi.fn<GenreRepository['delete']>(notStubbed('GenreRepository.delete'))

  override list(...args: Parameters<GenreRepository['list']>): ReturnType<GenreRepository['list']> {
    return this.listMock(...args)
  }

  override get(...args: Parameters<GenreRepository['get']>): ReturnType<GenreRepository['get']> {
    return this.getMock(...args)
  }

  override create(
    ...args: Parameters<GenreRepository['create']>
  ): ReturnType<GenreRepository['create']> {
    return this.createMock(...args)
  }

  override update(
    ...args: Parameters<GenreRepository['update']>
  ): ReturnType<GenreRepository['update']> {
    return this.updateMock(...args)
  }

  override delete(
    ...args: Parameters<GenreRepository['delete']>
  ): ReturnType<GenreRepository['delete']> {
    return this.deleteMock(...args)
  }
}
