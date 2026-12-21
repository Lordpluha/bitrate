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
import { UpdateGenreUseCase } from './update-genre.use-case'

const updateMock = vi.fn<(input: UpdateGenreInput) => Promise<Genre>>()

class StubGenreRepository extends GenreRepository {
  override list(_query: ListGenresQuery): Promise<Page<Genre>> {
    throw new Error('not used')
  }

  override get(_id: string): Promise<Genre> {
    throw new Error('not used')
  }

  override create(_input: CreateGenreInput): Promise<Genre> {
    throw new Error('not used')
  }

  override update(input: UpdateGenreInput): Promise<Genre> {
    return updateMock(input)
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

function create(): UpdateGenreUseCase {
  TestBed.resetTestingModule()
  TestBed.configureTestingModule({
    providers: [{ provide: GenreRepository, useClass: StubGenreRepository }],
  })

  return TestBed.inject(UpdateGenreUseCase)
}

describe('UpdateGenreUseCase', () => {
  it('saves the changed fields and returns the updated genre', async () => {
    const updated = genre()
    updateMock.mockReset().mockResolvedValue(updated)
    const input: UpdateGenreInput = { id: updated.id, name: 'Retrowave' }

    const result = await create().execute(input)

    expect(result).toBe(updated)
    expect(updateMock).toHaveBeenCalledWith({
      id: '3f2504e0-4f89-41d3-9a0c-0305e82c3301',
      name: 'Retrowave',
    })
  })
})
