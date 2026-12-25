import { TestBed } from '@angular/core/testing'
import {
  type ListPlaylistsQuery,
  type Playlist,
  type PlaylistDetail,
  PlaylistRepository,
} from '@domain/playlist'
import { DEFAULT_PAGE_SIZE, type Page } from '@domain/shared'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { GetPlaylistUseCase } from './get-playlist.use-case'
import { GetPlaylistStatsUseCase } from './get-playlist-stats.use-case'
import { ListPlaylistsUseCase } from './list-playlists.use-case'

const list = vi.fn<(query: ListPlaylistsQuery) => Promise<Page<Playlist>>>()
const getById = vi.fn<(id: string) => Promise<PlaylistDetail>>()

class StubPlaylistRepository extends PlaylistRepository {
  override list(query: ListPlaylistsQuery): Promise<Page<Playlist>> {
    return list(query)
  }

  override getById(id: string): Promise<PlaylistDetail> {
    return getById(id)
  }

  override setVisibility(): Promise<void> {
    throw new Error('not used')
  }

  override takeDown(): Promise<void> {
    throw new Error('not used')
  }

  override restore(): Promise<void> {
    throw new Error('not used')
  }
}

const playlist: Playlist = {
  id: '3f2504e0-4f89-41d3-9a0c-0305e82c3301',
  title: 'Night Drive',
  ownerId: '9f2504e0-4f89-41d3-9a0c-0305e82c3302',
  ownerUsername: 'listener',
  isPublic: true,
  followersCount: 3,
  trackCount: 0,
  takenDownAt: null,
  createdAt: new Date('2026-09-01T09:59:00.000Z'),
  updatedAt: new Date('2026-09-01T09:59:00.000Z'),
}

function pageOf(total: number): Page<Playlist> {
  return { items: [playlist], total, page: 1, limit: DEFAULT_PAGE_SIZE }
}

describe('playlist reads', () => {
  beforeEach(() => {
    list.mockReset()
    getById.mockReset()
    TestBed.resetTestingModule()
    TestBed.configureTestingModule({
      providers: [{ provide: PlaylistRepository, useClass: StubPlaylistRepository }],
    })
  })

  it('returns the playlist the repository finds by id', async () => {
    const detail: PlaylistDetail = {
      ...playlist,
      description: null,
      collaborative: false,
      tracks: [],
    }
    getById.mockResolvedValue(detail)

    expect(await TestBed.inject(GetPlaylistUseCase).execute(playlist.id)).toBe(detail)
    expect(getById).toHaveBeenCalledWith(playlist.id)
  })

  it('lists one default-sized page with the given filter', async () => {
    const page = pageOf(1)
    list.mockResolvedValue(page)

    const result = await TestBed.inject(ListPlaylistsUseCase).execute({
      page: 3,
      filter: { status: 'active', query: 'night' },
    })

    expect(result).toBe(page)
    expect(list).toHaveBeenCalledWith({
      page: 3,
      limit: DEFAULT_PAGE_SIZE,
      filter: { status: 'active', query: 'night' },
    })
  })

  it('lists without narrowing when no filter is given', async () => {
    list.mockResolvedValue(pageOf(0))

    await TestBed.inject(ListPlaylistsUseCase).execute({ page: 1 })

    expect(list).toHaveBeenCalledWith({ page: 1, limit: DEFAULT_PAGE_SIZE, filter: {} })
  })

  it('counts live and taken-down playlists from the playlist list', async () => {
    list.mockImplementation(({ filter }) =>
      Promise.resolve(pageOf(filter.status === 'active' ? 12 : 4)),
    )

    expect(await TestBed.inject(GetPlaylistStatsUseCase).execute()).toEqual({
      live: 12,
      takenDown: 4,
    })
    expect(list).toHaveBeenCalledWith({ page: 1, limit: 1, filter: { status: 'deactivated' } })
  })
})
