import { TestBed } from '@angular/core/testing'
import {
  type CreateGenreInput,
  type Genre,
  GenreRepository,
  type ListGenresQuery,
  type UpdateGenreInput,
} from '@domain/genre'
import { DEFAULT_PAGE_SIZE, type Page } from '@domain/shared'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ListGenresUseCase } from './list-genres.use-case'

const listMock = vi.fn<(query: ListGenresQuery) => Promise<Page<Genre>>>()

class StubGenreRepository extends GenreRepository {
  override list(query: ListGenresQuery): Promise<Page<Genre>> {
    return listMock(query)
  }

  override get(_id: string): Promise<Genre> {
    throw new Error('not used')
  }

  override create(_input: CreateGenreInput): Promise<Genre> {
    throw new Error('not used')
  }

  override update(_input: UpdateGenreInput): Promise<Genre> {
    throw new Error('not used')
  }

  override delete(_id: string): Promise<void> {
    throw new Error('not used')
  }
}

function genre(): Genre {
  return {
    id: '3f2504e0-4f89-41d3-9a0c-0305e82c3301',
    slug: 'synthwave',
    name: 'Synthwave',
    description: null,
    color: null,
    counts: { tracks: 0, albums: 0, artists: 0 },
    createdAt: new Date('2026-09-01T00:00:00.000Z'),
    updatedAt: new Date('2026-09-01T00:00:00.000Z'),
  }
}

function create(): ListGenresUseCase {
  TestBed.resetTestingModule()
  TestBed.configureTestingModule({
    providers: [{ provide: GenreRepository, useClass: StubGenreRepository }],
  })

  return TestBed.inject(ListGenresUseCase)
}

const PAGE: Page<Genre> = { items: [genre()], total: 1, page: 2, limit: DEFAULT_PAGE_SIZE }

describe('ListGenresUseCase', () => {
  beforeEach(() => {
    listMock.mockReset().mockResolvedValue(PAGE)
  })

  it('requests the page with the default page size and the given filter', async () => {
    const result = await create().execute({ page: 2, filter: { query: 'synth' } })

    expect(result).toBe(PAGE)
    expect(listMock).toHaveBeenCalledWith({ page: 2, limit: 20, filter: { query: 'synth' } })
  })

  it('sends an empty filter when none is given', async () => {
    await create().execute({ page: 1 })

    expect(listMock).toHaveBeenCalledWith({ page: 1, limit: 20, filter: {} })
  })
})
