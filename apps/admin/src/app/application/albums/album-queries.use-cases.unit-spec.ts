import { TestBed } from '@angular/core/testing'
import { type Album, type AlbumDetail, AlbumRepository, type ListAlbumsQuery } from '@domain/album'
import { DEFAULT_PAGE_SIZE, type Page } from '@domain/shared'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { GetAlbumUseCase } from './get-album.use-case'
import { GetAlbumStatsUseCase } from './get-album-stats.use-case'
import { ListAlbumsUseCase } from './list-albums.use-case'

const list = vi.fn<(query: ListAlbumsQuery) => Promise<Page<Album>>>()
const getById = vi.fn<(id: string) => Promise<AlbumDetail>>()

class StubAlbumRepository extends AlbumRepository {
  override list(query: ListAlbumsQuery): Promise<Page<Album>> {
    return list(query)
  }

  override getById(id: string): Promise<AlbumDetail> {
    return getById(id)
  }

  override takeDown(): Promise<void> {
    throw new Error('not used')
  }

  override restore(): Promise<void> {
    throw new Error('not used')
  }
}

function album(overrides: Partial<Album> = {}): Album {
  return {
    id: '3f2504e0-4f89-41d3-9a0c-0305e82c3301',
    title: 'Night Signal',
    artistId: '9f2504e0-4f89-41d3-9a0c-0305e82c3302',
    artistUsername: 'dj-test',
    coverUrl: null,
    type: 'ALBUM',
    totalTracks: 2,
    releaseDate: null,
    takenDownAt: null,
    createdAt: new Date('2026-09-01T09:59:00.000Z'),
    updatedAt: new Date('2026-09-01T09:59:00.000Z'),
    ...overrides,
  }
}

function page(items: Album[], total: number): Page<Album> {
  return { items, total, page: 1, limit: DEFAULT_PAGE_SIZE }
}

describe('album query use cases', () => {
  beforeEach(() => {
    list.mockReset()
    getById.mockReset()
    TestBed.resetTestingModule()
    TestBed.configureTestingModule({
      providers: [{ provide: AlbumRepository, useClass: StubAlbumRepository }],
    })
  })

  it('counts live and taken-down albums from the album list', async () => {
    list.mockImplementation(({ filter }) =>
      Promise.resolve(page([], filter.status === 'deactivated' ? 4 : 312)),
    )

    expect(await TestBed.inject(GetAlbumStatsUseCase).execute()).toEqual({
      live: 312,
      takenDown: 4,
    })
    expect(list).toHaveBeenCalledWith({ page: 1, limit: 1, filter: { status: 'active' } })
    expect(list).toHaveBeenCalledWith({ page: 1, limit: 1, filter: { status: 'deactivated' } })
  })

  it('fetches one album by id and returns its detail', async () => {
    const detail: AlbumDetail = {
      ...album(),
      description: null,
      label: null,
      copyright: null,
      tracks: [],
    }
    getById.mockResolvedValue(detail)

    const result = await TestBed.inject(GetAlbumUseCase).execute(detail.id)

    expect(result).toBe(detail)
    expect(getById).toHaveBeenCalledWith('3f2504e0-4f89-41d3-9a0c-0305e82c3301')
  })

  it('lists a page of albums with the default page size and the given filter', async () => {
    const listed = page([album()], 41)
    list.mockResolvedValue(listed)

    const result = await TestBed.inject(ListAlbumsUseCase).execute({
      page: 3,
      filter: { query: 'night', status: 'active' },
    })

    expect(result).toBe(listed)
    expect(list).toHaveBeenCalledWith({
      page: 3,
      limit: DEFAULT_PAGE_SIZE,
      filter: { query: 'night', status: 'active' },
    })
  })

  it('lists albums with an empty filter when none is given', async () => {
    list.mockResolvedValue(page([], 0))

    await TestBed.inject(ListAlbumsUseCase).execute({ page: 1 })

    expect(list).toHaveBeenCalledWith({ page: 1, limit: DEFAULT_PAGE_SIZE, filter: {} })
  })
})
