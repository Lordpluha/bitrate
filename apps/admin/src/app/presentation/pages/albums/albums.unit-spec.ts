import { CountOpenReportsUseCase } from '@application/moderation'
import { provideLocationMocks } from '@angular/common/testing'
import { provideZonelessChangeDetection } from '@angular/core'
import { TestBed } from '@angular/core/testing'
import { provideRouter, type Routes } from '@angular/router'
import { RouterTestingHarness } from '@angular/router/testing'
import { type Album, AlbumRepository } from '@domain/album'
import { beforeEach, describe, expect, it } from 'vitest'
import { AlbumsPage } from './albums'
import { provideTestTransloco } from '@testing/transloco'
import { album as sharedAlbum, StubAlbumRepository } from '@testing/album'

/** An album with a release date. */
const album = (overrides: Partial<Album> = {}): Album =>
  sharedAlbum({
    releaseDate: new Date('2026-01-01T00:00:00.000Z'),
    createdAt: new Date('2026-09-01T00:00:00.000Z'),
    updatedAt: new Date('2026-09-01T00:00:00.000Z'),
    ...overrides,
  })

const routes: Routes = [{ path: 'albums', component: AlbumsPage }]

describe('AlbumsPage', () => {
  let harness: RouterTestingHarness
  let albums: StubAlbumRepository

  beforeEach(async () => {
    albums = new StubAlbumRepository()
    albums.listMock.mockResolvedValue({
      items: [
        album(),
        album({
          id: '9f2504e0-4f89-41d3-9a0c-0305e82c3302',
          title: 'Static Lines',
          takenDownAt: new Date('2026-09-05T00:00:00.000Z'),
        }),
      ],
      total: 2,
      page: 1,
      limit: 20,
    })

    TestBed.resetTestingModule()
    TestBed.configureTestingModule({
      providers: [
        ...provideTestTransloco(),
        { provide: CountOpenReportsUseCase, useValue: { execute: () => Promise.resolve(2) } },
        provideZonelessChangeDetection(),
        provideRouter(routes),
        provideLocationMocks(),
        { provide: AlbumRepository, useValue: albums },
      ],
    })
    harness = await RouterTestingHarness.create()
  })

  it('lists active albums by default and flags a taken-down one when it is shown', async () => {
    await harness.navigateByUrl('/albums', AlbumsPage)
    await harness.fixture.whenStable()

    expect(albums.listMock).toHaveBeenCalledWith(
      expect.objectContaining({ page: 1, filter: expect.objectContaining({ status: 'active' }) }),
    )
    const rows = harness.routeNativeElement?.querySelectorAll('tbody tr') ?? []
    expect(rows).toHaveLength(2)
    expect(rows[0]?.textContent).toContain('Night Signal')
    expect(rows[0]?.textContent).not.toContain('Taken down')
    expect(rows[1]?.textContent).toContain('Taken down')
  })

  it('links each album to its detail page', async () => {
    await harness.navigateByUrl('/albums', AlbumsPage)
    await harness.fixture.whenStable()

    const link = harness.routeNativeElement?.querySelector<HTMLAnchorElement>('tbody a')
    expect(link?.getAttribute('href')).toBe('/albums/3f2504e0-4f89-41d3-9a0c-0305e82c3301')
  })

  it('reads the take-down filter, artist and sort from the URL', async () => {
    await harness.navigateByUrl(
      '/albums?resourceStatus=deactivated&artistId=9f2504e0-4f89-41d3-9a0c-0305e82c3302&sort=title&dir=asc&page=2',
      AlbumsPage,
    )
    await harness.fixture.whenStable()

    expect(albums.listMock).toHaveBeenCalledWith({
      page: 2,
      limit: 20,
      filter: {
        query: undefined,
        status: 'deactivated',
        artistId: '9f2504e0-4f89-41d3-9a0c-0305e82c3302',
        sort: { field: 'title', direction: 'asc' },
      },
    })
    expect(harness.routeNativeElement?.textContent).toContain('Clear artist filter')
  })

  it('falls back to the active list when the URL carries an unknown status or sort field', async () => {
    await harness.navigateByUrl('/albums?resourceStatus=bogus&sort=description&dir=asc', AlbumsPage)
    await harness.fixture.whenStable()

    expect(albums.listMock).toHaveBeenCalledWith(
      expect.objectContaining({
        filter: expect.objectContaining({ status: 'active', sort: undefined }),
      }),
    )
  })

  it('shows the empty message when nothing matches', async () => {
    albums.listMock.mockResolvedValue({ items: [], total: 0, page: 1, limit: 20 })

    await harness.navigateByUrl('/albums', AlbumsPage)
    await harness.fixture.whenStable()

    expect(harness.routeNativeElement?.textContent).toContain('No albums yet')
  })

  it('reports a failed load instead of an empty list', async () => {
    albums.listMock.mockRejectedValue(new Error('boom'))

    await harness.navigateByUrl('/albums', AlbumsPage)
    await harness.fixture.whenStable()

    expect(harness.routeNativeElement?.textContent).toContain('Couldn’t load albums')
  })
})
