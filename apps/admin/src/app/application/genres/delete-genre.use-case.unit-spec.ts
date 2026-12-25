import { TestBed } from '@angular/core/testing'
import { type Genre, GenreRepository } from '@domain/genre'
import { ActionNotAllowedError } from '@domain/shared'
import { genre as sharedGenre, StubGenreRepository } from '@testing/genre'
import { beforeEach, describe, expect, it } from 'vitest'
import { DeleteGenreUseCase } from './delete-genre.use-case'

/** A bare synthwave genre — no description or colour — tagged on as many items as `counts` says. */
function genre(counts: Genre['counts']): Genre {
  return sharedGenre({
    slug: 'synthwave',
    name: 'Synthwave',
    description: null,
    color: null,
    counts,
    createdAt: new Date('2026-09-01T00:00:00.000Z'),
    updatedAt: new Date('2026-09-01T00:00:00.000Z'),
  })
}

let genres: StubGenreRepository

function create(): DeleteGenreUseCase {
  TestBed.resetTestingModule()
  TestBed.configureTestingModule({
    providers: [{ provide: GenreRepository, useValue: genres }],
  })

  return TestBed.inject(DeleteGenreUseCase)
}

describe('DeleteGenreUseCase', () => {
  beforeEach(() => {
    genres = new StubGenreRepository()
    genres.deleteMock.mockResolvedValue(undefined)
  })

  it('deletes an unreferenced genre', async () => {
    await create().execute(genre({ tracks: 0, albums: 0, artists: 0 }))

    expect(genres.deleteMock).toHaveBeenCalledWith('3f2504e0-4f89-41d3-9a0c-0305e82c3301')
  })

  it('refuses a referenced genre without calling the API', async () => {
    await expect(create().execute(genre({ tracks: 2, albums: 0, artists: 0 }))).rejects.toThrow(
      ActionNotAllowedError,
    )
    expect(genres.deleteMock).not.toHaveBeenCalled()
  })
})
