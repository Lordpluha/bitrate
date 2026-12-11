import { Location } from '@angular/common'
import { provideLocationMocks } from '@angular/common/testing'
import { provideZonelessChangeDetection } from '@angular/core'
import { TestBed } from '@angular/core/testing'
import { provideRouter, type Routes } from '@angular/router'
import { RouterTestingHarness } from '@angular/router/testing'
import { SessionStore } from '@application/session'
import { ArtistRepository } from '@domain/artist'
import type { Permission } from '@domain/access'
import { ExportRepository } from '@domain/export'
import { FileSaver } from '@presentation/components'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ArtistsPage } from './artists'
import { provideTestTransloco } from '@testing/transloco'
import { artist, StubArtistRepository } from '@testing/artist'
import { StubExportRepository } from '@testing/export'

const routes: Routes = [{ path: 'artists', component: ArtistsPage }]

describe('ArtistsPage', () => {
  let harness: RouterTestingHarness
  let artists: StubArtistRepository
  let exports: StubExportRepository

  beforeEach(async () => {
    artists = new StubArtistRepository()
    exports = new StubExportRepository()
    artists.listMock.mockResolvedValue({ items: [artist()], total: 1, page: 1, limit: 20 })

    TestBed.resetTestingModule()
    TestBed.configureTestingModule({
      providers: [
        ...provideTestTransloco(),
        provideZonelessChangeDetection(),
        provideRouter(routes),
        provideLocationMocks(),
        { provide: ArtistRepository, useValue: artists },
        { provide: ExportRepository, useValue: exports },
      ],
    })
    harness = await RouterTestingHarness.create()
  })

  it('patches the URL with the sort and resets to page one, and reloads with it', async () => {
    await harness.navigateByUrl('/artists?page=3', ArtistsPage)
    await harness.fixture.whenStable()
    expect(artists.listMock.mock.calls.filter(([query]) => query.limit !== 1)).toHaveLength(1)

    harness.routeNativeElement?.querySelector<HTMLButtonElement>('app-sort-header button')?.click()
    await harness.fixture.whenStable()

    const location = TestBed.inject(Location)
    expect(location.path()).toBe('/artists?sort=username&dir=asc')
    expect(artists.listMock).toHaveBeenLastCalledWith(
      expect.objectContaining({
        page: 1,
        filter: expect.objectContaining({ sort: { field: 'username', direction: 'asc' } }),
      }),
    )
  })

  it('clears the sort on a third click, reaching the API with neither sort nor order', async () => {
    await harness.navigateByUrl('/artists', ArtistsPage)
    await harness.fixture.whenStable()

    const button = () =>
      harness.routeNativeElement?.querySelector<HTMLButtonElement>('app-sort-header button')

    button()?.click()
    await harness.fixture.whenStable()
    button()?.click()
    await harness.fixture.whenStable()
    button()?.click()
    await harness.fixture.whenStable()

    const location = TestBed.inject(Location)
    expect(location.path()).toBe('/artists')
    expect(artists.listMock).toHaveBeenLastCalledWith(
      expect.objectContaining({ filter: expect.objectContaining({ sort: undefined }) }),
    )
  })
})

describe('ArtistsPage — CSV export', () => {
  let harness: RouterTestingHarness
  let artists: StubArtistRepository
  let exports: StubExportRepository

  const operator = (permissions: Permission[]) =>
    TestBed.inject(SessionStore).set({
      id: '3f2504e0-4f89-41d3-9a0c-0305e82c3399',
      email: 'ops@bitrate.me',
      username: 'ops',
      roleId: 'c1b1d2e3-4f5a-4b6c-8d7e-9f0a1b2c3d4e',
      roleName: 'MODERATOR',
      permissions,
    })
  const exportButton = () =>
    Array.from(
      (harness.routeNativeElement as HTMLElement).querySelectorAll<HTMLButtonElement>('button'),
    ).find((candidate) => candidate.textContent?.trim().startsWith('Export CSV'))

  beforeEach(async () => {
    artists = new StubArtistRepository()
    exports = new StubExportRepository()
    artists.listMock.mockResolvedValue({ items: [artist()], total: 1, page: 1, limit: 20 })
    exports.exportArtistsMock.mockResolvedValue({
      blob: new Blob(['id\r\n']),
      filename: 'export.csv',
      truncated: false,
    })

    TestBed.resetTestingModule()
    TestBed.configureTestingModule({
      providers: [
        ...provideTestTransloco(),
        provideZonelessChangeDetection(),
        provideRouter(routes),
        provideLocationMocks(),
        { provide: ArtistRepository, useValue: artists },
        { provide: ExportRepository, useValue: exports },
        { provide: FileSaver, useValue: { save: vi.fn() } },
      ],
    })
    harness = await RouterTestingHarness.create()
  })

  it('offers no export to an operator without artists:export', async () => {
    operator(['artists:read'])
    await harness.navigateByUrl('/artists', ArtistsPage)
    await harness.fixture.whenStable()

    expect(exportButton()).toBeUndefined()
  })

  it('offers the export to an operator with artists:export', async () => {
    operator(['artists:read', 'artists:export'])
    await harness.navigateByUrl('/artists', ArtistsPage)
    await harness.fixture.whenStable()

    expect(exportButton()).toBeDefined()
  })

  it('exports the filters and sort in the URL, not the loaded page', async () => {
    operator(['artists:read', 'artists:export'])
    await harness.navigateByUrl(
      '/artists?q=dj&status=all&sort=username&dir=asc&page=2',
      ArtistsPage,
    )
    await harness.fixture.whenStable()

    exportButton()?.click()
    await harness.fixture.whenStable()

    expect(exports.exportArtistsMock).toHaveBeenCalledTimes(1)
    expect(exports.exportArtistsMock).toHaveBeenCalledWith({
      query: 'dj',
      verified: undefined,
      status: 'all',
      sort: { field: 'username', direction: 'asc' },
    })
  })
})
