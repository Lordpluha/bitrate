import { TestBed } from '@angular/core/testing'
import {
  type CreateGenreInput,
  type Genre,
  GenreRepository,
  type ListGenresQuery,
  type UpdateGenreInput,
} from '@domain/genre'
import type { Page } from '@domain/shared'
import { describe, expect, it, vi } from 'vitest'
import { CreateGenreUseCase } from './create-genre.use-case'

const createMock = vi.fn<(input: CreateGenreInput) => Promise<Genre>>()

class StubGenreRepository extends GenreRepository {
  override list(_query: ListGenresQuery): Promise<Page<Genre>> {
    throw new Error('not used')
  }

  override get(_id: string): Promise<Genre> {
    throw new Error('not used')
  }

  override create(input: CreateGenreInput): Promise<Genre> {
    return createMock(input)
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

function create(): CreateGenreUseCase {
  TestBed.resetTestingModule()
  TestBed.configureTestingModule({
    providers: [{ provide: GenreRepository, useClass: StubGenreRepository }],
  })

  return TestBed.inject(CreateGenreUseCase)
}

describe('CreateGenreUseCase', () => {
  it('creates the genre from the form input and returns the stored genre', async () => {
    const created = genre()
    createMock.mockReset().mockResolvedValue(created)
    const input: CreateGenreInput = { name: 'Synthwave', color: '#ff00aa' }

    const result = await create().execute(input)

    expect(result).toBe(created)
    expect(createMock).toHaveBeenCalledWith({ name: 'Synthwave', color: '#ff00aa' })
  })
})
