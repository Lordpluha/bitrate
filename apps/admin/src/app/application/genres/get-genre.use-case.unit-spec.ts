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
import { GetGenreUseCase } from './get-genre.use-case'

const getMock = vi.fn<(id: string) => Promise<Genre>>()

class StubGenreRepository extends GenreRepository {
  override list(_query: ListGenresQuery): Promise<Page<Genre>> {
    throw new Error('not used')
  }

  override get(id: string): Promise<Genre> {
    return getMock(id)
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

function create(): GetGenreUseCase {
  TestBed.resetTestingModule()
  TestBed.configureTestingModule({
    providers: [{ provide: GenreRepository, useClass: StubGenreRepository }],
  })

  return TestBed.inject(GetGenreUseCase)
}

describe('GetGenreUseCase', () => {
  it('fetches one genre by id and returns it', async () => {
    const found = genre()
    getMock.mockReset().mockResolvedValue(found)

    const result = await create().execute(found.id)

    expect(result).toBe(found)
    expect(getMock).toHaveBeenCalledWith('3f2504e0-4f89-41d3-9a0c-0305e82c3301')
  })
})
