import { TestBed } from '@angular/core/testing'
import {
  type Artist,
  type ArtistAlbum,
  type ArtistDetail,
  ArtistRepository,
  type ArtistTrack,
  type ListArtistsQuery,
} from '@domain/artist'
import { DEFAULT_PAGE_SIZE, type Page } from '@domain/shared'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { GetArtistUseCase } from './get-artist.use-case'
import { ListArtistsUseCase } from './list-artists.use-case'

const list = vi.fn<(query: ListArtistsQuery) => Promise<Page<Artist>>>()
const getById = vi.fn<(id: string) => Promise<ArtistDetail>>()

class StubArtistRepository extends ArtistRepository {
  override list(query: ListArtistsQuery): Promise<Page<Artist>> {
    return list(query)
  }

  override getById(id: string): Promise<ArtistDetail> {
    return getById(id)
  }

  override setVerification(): Promise<Artist> {
    throw new Error('not used')
  }

  override setPromotion(): Promise<Artist> {
    throw new Error('not used')
  }

  override deactivate(): Promise<void> {
    throw new Error('not used')
  }

  override restore(): Promise<void> {
    throw new Error('not used')
  }

  override revokeSessions(): Promise<number> {
    throw new Error('not used')
  }

  override listTracks(): Promise<Page<ArtistTrack>> {
    throw new Error('not used')
  }

  override listAlbums(): Promise<Page<ArtistAlbum>> {
    throw new Error('not used')
  }
}

function artist(overrides: Partial<Artist> = {}): Artist {
  return {
    id: '3f2504e0-4f89-41d3-9a0c-0305e82c3301',
    username: 'dj-test',
    email: 'dj@example.com',
    verified: false,
    promotionEnabled: false,
    monthlyListeners: 0,
    country: null,
    createdAt: new Date('2026-09-01T09:59:00.000Z'),
    deactivatedAt: null,
    ...overrides,
  }
}

describe('artist query use cases', () => {
  beforeEach(() => {
    list.mockReset()
    getById.mockReset()
    TestBed.resetTestingModule()
    TestBed.configureTestingModule({
      providers: [{ provide: ArtistRepository, useClass: StubArtistRepository }],
    })
  })

  it('fetches one artist by id and returns its detail', async () => {
    const detail: ArtistDetail = {
      ...artist(),
      counts: { tracks: 3, albums: 1, activeSessions: 2, openReports: 0 },
    }
    getById.mockResolvedValue(detail)

    const result = await TestBed.inject(GetArtistUseCase).execute(detail.id)

    expect(result).toBe(detail)
    expect(getById).toHaveBeenCalledWith('3f2504e0-4f89-41d3-9a0c-0305e82c3301')
  })

  it('lists a page of artists with the default page size and the given filter', async () => {
    const listed: Page<Artist> = { items: [artist()], total: 57, page: 2, limit: DEFAULT_PAGE_SIZE }
    list.mockResolvedValue(listed)

    const result = await TestBed.inject(ListArtistsUseCase).execute({
      page: 2,
      filter: { query: 'dj', verified: true },
    })

    expect(result).toBe(listed)
    expect(list).toHaveBeenCalledWith({
      page: 2,
      limit: DEFAULT_PAGE_SIZE,
      filter: { query: 'dj', verified: true },
    })
  })

  it('lists artists with an empty filter when none is given', async () => {
    list.mockResolvedValue({ items: [], total: 0, page: 1, limit: DEFAULT_PAGE_SIZE })

    await TestBed.inject(ListArtistsUseCase).execute({ page: 1 })

    expect(list).toHaveBeenCalledWith({ page: 1, limit: DEFAULT_PAGE_SIZE, filter: {} })
  })
})
