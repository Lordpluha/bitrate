import { provideLocationMocks } from '@angular/common/testing'
import { provideZonelessChangeDetection } from '@angular/core'
import { TestBed } from '@angular/core/testing'
import { provideRouter, Router, type Routes } from '@angular/router'
import { RouterTestingHarness } from '@angular/router/testing'
import { SessionStore } from '@application/session'
import type { Permission } from '@domain/access'
import { type Track, TrackReencryptionRepository, TrackRepository } from '@domain/track'
import { ExportRepository } from '@domain/export'
import { FileSaver } from '@presentation/components'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { CatalogPage } from './catalog'
import { provideTestTransloco } from '@testing/transloco'
import { StubExportRepository } from '@testing/export'
import {
  track as sharedTrack,
  StubTrackReencryptionRepository,
  StubTrackRepository,
} from '@testing/track'

/** A track the transcoder gave up on — what the catalog's failed filter shows. */
const track = (overrides: Partial<Track> = {}): Track =>
  sharedTrack({
    processingStatus: 'FAILED',
    processingError: 'timed out',
    processingAttempts: 3,
    ...overrides,
  })

let tracks: StubTrackRepository
let exports: StubExportRepository

const routes: Routes = [{ path: 'catalog', component: CatalogPage }]
const ATTENTION_NOTE = 'Ordered by what needs attention'

describe('CatalogPage — attention-first default', () => {
  let harness: RouterTestingHarness

  beforeEach(async () => {
    tracks = new StubTrackRepository()
    exports = new StubExportRepository()
    tracks.listMock.mockResolvedValue({ items: [track()], total: 1, page: 1, limit: 20 })

    TestBed.resetTestingModule()
    TestBed.configureTestingModule({
      providers: [
        ...provideTestTransloco(),
        provideZonelessChangeDetection(),
        provideRouter(routes),
        provideLocationMocks(),
        { provide: TrackRepository, useValue: tracks },
        { provide: ExportRepository, useValue: exports },
      ],
    })
    harness = await RouterTestingHarness.create()
  })

  it('explains the attention-first order when unsorted', async () => {
    await harness.navigateByUrl('/catalog', CatalogPage)
    await harness.fixture.whenStable()

    expect(harness.routeNativeElement?.textContent).toContain(ATTENTION_NOTE)
  })

  it('hides the explanation once a sort is chosen', async () => {
    await harness.navigateByUrl('/catalog?sort=title&dir=asc', CatalogPage)
    await harness.fixture.whenStable()

    expect(harness.routeNativeElement?.textContent).not.toContain(ATTENTION_NOTE)
  })

  it('brings the explanation back, and drops sort/order from the request, once the sort is cleared', async () => {
    await harness.navigateByUrl('/catalog?sort=title&dir=asc', CatalogPage)
    await harness.fixture.whenStable()

    harness.routeNativeElement?.querySelector<HTMLButtonElement>('app-sort-header button')?.click()
    await harness.fixture.whenStable()

    harness.routeNativeElement?.querySelector<HTMLButtonElement>('app-sort-header button')?.click()
    await harness.fixture.whenStable()

    expect(harness.routeNativeElement?.textContent).toContain(ATTENTION_NOTE)
    expect(tracks.listMock).toHaveBeenLastCalledWith(
      expect.objectContaining({ filter: expect.objectContaining({ sort: undefined }) }),
    )
  })
})

/** Longer than the page's search debounce, so a pending keystroke would have reached the URL. */
const AFTER_DEBOUNCE_MS = 350
const afterDebounce = () => new Promise((resolve) => setTimeout(resolve, AFTER_DEBOUNCE_MS))

describe('CatalogPage — search box', () => {
  let harness: RouterTestingHarness

  beforeEach(async () => {
    tracks = new StubTrackRepository()
    exports = new StubExportRepository()
    tracks.listMock.mockResolvedValue({ items: [track()], total: 1, page: 1, limit: 20 })

    TestBed.resetTestingModule()
    TestBed.configureTestingModule({
      providers: [
        ...provideTestTransloco(),
        provideZonelessChangeDetection(),
        provideRouter(routes),
        provideLocationMocks(),
        { provide: TrackRepository, useValue: tracks },
        { provide: ExportRepository, useValue: exports },
      ],
    })
    harness = await RouterTestingHarness.create()
  })

  it('keeps the page of a history entry whose search differs, instead of resetting it', async () => {
    await harness.navigateByUrl('/catalog?q=first&page=3', CatalogPage)
    await afterDebounce()

    await harness.navigateByUrl('/catalog?q=second&page=2', CatalogPage)
    await afterDebounce()
    await harness.fixture.whenStable()

    expect(TestBed.inject(Router).url).toBe('/catalog?q=second&page=2')
  })

  it('still sends a typed search to the URL from page one', async () => {
    await harness.navigateByUrl('/catalog?page=3', CatalogPage)
    await afterDebounce()

    const box =
      harness.routeNativeElement?.querySelector<HTMLInputElement>('app-search-field input')
    if (!box) throw new Error('search box not rendered')
    box.value = 'drive'
    box.dispatchEvent(new Event('input'))
    await afterDebounce()
    await harness.fixture.whenStable()

    expect(TestBed.inject(Router).url).toBe('/catalog?q=drive')
  })
})

describe('CatalogPage — batch take-down', () => {
  const FIRST = '3f2504e0-4f89-41d3-9a0c-0305e82c3301'
  const SECOND = '3f2504e0-4f89-41d3-9a0c-0305e82c3302'
  let harness: RouterTestingHarness

  const operator = (permissions: Permission[]) =>
    TestBed.inject(SessionStore).set({
      id: '3f2504e0-4f89-41d3-9a0c-0305e82c3399',
      email: 'ops@bitrate.me',
      username: 'ops',
      roleId: 'c1b1d2e3-4f5a-4b6c-8d7e-9f0a1b2c3d4e',
      roleName: 'MODERATOR',
      permissions,
    })
  const host = () => harness.routeNativeElement as HTMLElement
  const bar = () => host().querySelector('[aria-label="Batch actions"]')
  const dialog = () => document.body.querySelector('[data-slot="dialog-content"]')
  const button = (root: ParentNode | null, text: string) =>
    Array.from(root?.querySelectorAll<HTMLButtonElement>('button') ?? []).find((candidate) =>
      candidate.textContent?.trim().startsWith(text),
    )

  beforeEach(async () => {
    tracks = new StubTrackRepository()
    exports = new StubExportRepository()
    tracks.listMock.mockResolvedValue({
      items: [
        track({ id: FIRST, title: 'Night Drive' }),
        track({ id: SECOND, title: 'Day Drive' }),
      ],
      total: 2,
      page: 1,
      limit: 20,
    })

    TestBed.resetTestingModule()
    TestBed.configureTestingModule({
      providers: [
        ...provideTestTransloco(),
        provideZonelessChangeDetection(),
        provideRouter(routes),
        provideLocationMocks(),
        { provide: TrackRepository, useValue: tracks },
        { provide: ExportRepository, useValue: exports },
      ],
    })
    harness = await RouterTestingHarness.create()
  })

  it('offers no checkboxes to an operator without tracks:delete', async () => {
    operator(['tracks:read'])
    await harness.navigateByUrl('/catalog', CatalogPage)
    await harness.fixture.whenStable()

    expect(host().querySelectorAll('input[type="checkbox"]')).toHaveLength(0)
  })

  it('lists every selected title in the confirm dialog and summarises per-row results', async () => {
    operator(['tracks:read', 'tracks:delete'])
    tracks.takeDownManyMock.mockResolvedValue({
      items: [
        { id: FIRST, outcome: 'succeeded' },
        { id: SECOND, outcome: 'failed', failure: { code: 'NOT_FOUND', message: 'Track gone' } },
      ],
      succeeded: 1,
      failed: 1,
    })
    await harness.navigateByUrl('/catalog', CatalogPage)
    await harness.fixture.whenStable()

    host()
      .querySelector<HTMLInputElement>('input[aria-label="Select all tracks on this page"]')
      ?.click()
    await harness.fixture.whenStable()
    expect(bar()?.textContent).toContain('2 tracks selected')

    button(bar(), 'Take down')?.click()
    await harness.fixture.whenStable()
    const confirm = dialog()
    expect(
      Array.from(confirm?.querySelectorAll('li') ?? []).map((li) => li.textContent?.trim()),
    ).toEqual(['Night Drive', 'Day Drive'])

    button(confirm, 'Take down tracks')?.click()
    await harness.fixture.whenStable()

    expect(tracks.takeDownManyMock).toHaveBeenCalledWith([FIRST, SECOND])
    expect(dialog()?.textContent).toContain('1 succeeded, 1 failed')
    expect(dialog()?.textContent).toContain('Track gone')
  })
})

describe('CatalogPage — CSV export', () => {
  let harness: RouterTestingHarness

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
    tracks = new StubTrackRepository()
    exports = new StubExportRepository()
    tracks.listMock.mockResolvedValue({ items: [track()], total: 1, page: 1, limit: 20 })
    exports.exportTracksMock.mockResolvedValue({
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
        { provide: TrackRepository, useValue: tracks },
        { provide: ExportRepository, useValue: exports },
        { provide: FileSaver, useValue: { save: vi.fn() } },
      ],
    })
    harness = await RouterTestingHarness.create()
  })

  it('offers no export to an operator without tracks:export', async () => {
    operator(['tracks:read'])
    await harness.navigateByUrl('/catalog', CatalogPage)
    await harness.fixture.whenStable()

    expect(exportButton()).toBeUndefined()
  })

  it('offers the export to an operator with tracks:export', async () => {
    operator(['tracks:read', 'tracks:export'])
    await harness.navigateByUrl('/catalog', CatalogPage)
    await harness.fixture.whenStable()

    expect(exportButton()).toBeDefined()
  })

  it('exports the filters and sort in the URL, not the loaded page', async () => {
    operator(['tracks:read', 'tracks:export'])
    await harness.navigateByUrl('/catalog?q=x&sort=title&dir=asc&page=2', CatalogPage)
    await harness.fixture.whenStable()

    exportButton()?.click()
    await harness.fixture.whenStable()

    expect(exports.exportTracksMock).toHaveBeenCalledTimes(1)
    expect(exports.exportTracksMock).toHaveBeenCalledWith(
      expect.objectContaining({ query: 'x', sort: { field: 'title', direction: 'asc' } }),
    )
  })
})

describe('CatalogPage — figures and states', () => {
  let harness: RouterTestingHarness

  const host = () => harness.routeNativeElement as HTMLElement
  const tile = (label: string) =>
    Array.from(host().querySelectorAll('app-metric-tile')).find((candidate) =>
      candidate.textContent?.includes(label),
    )
  const buttonWith = (text: string) =>
    Array.from(host().querySelectorAll('button')).find((button) =>
      button.textContent?.includes(text),
    )
  const open = async (url = '/catalog') => {
    await harness.navigateByUrl(url, CatalogPage)
    await harness.fixture.whenStable()
  }
  /** The list's own page, and one-row answers for the KPI counts. */
  const serve = (rows: Track[]) =>
    tracks.listMock.mockImplementation(({ limit, filter }) =>
      Promise.resolve(
        limit === 1
          ? {
              items: [track({ processingStatus: 'PROCESSING' })],
              total: { READY: 1284, PROCESSING: 47, FAILED: 3 }[filter.processingStatus ?? 'READY'],
              page: 1,
              limit: 1,
            }
          : { items: rows, total: rows.length, page: 1, limit: limit ?? 20 },
      ),
    )

  beforeEach(async () => {
    tracks = new StubTrackRepository()
    exports = new StubExportRepository()
    TestBed.resetTestingModule()
    TestBed.configureTestingModule({
      providers: [
        ...provideTestTransloco(),
        provideZonelessChangeDetection(),
        provideRouter(routes),
        provideLocationMocks(),
        { provide: TrackRepository, useValue: tracks },
        { provide: ExportRepository, useValue: exports },
      ],
    })
    harness = await RouterTestingHarness.create()
  })

  it('counts live tracks by pipeline state above the list', async () => {
    serve([track()])
    await open()

    expect(tile('Ready')?.textContent).toContain((1284).toLocaleString())
    expect(tile('Processing')?.textContent).toContain('47')
    expect(tile('Failed')?.textContent).toContain('3')
  })

  it('reads the pipeline state in plain words and flags the failures on the page', async () => {
    serve([track(), track({ id: 'ok', title: 'Day Drive', processingStatus: 'READY' })])
    await open()

    const table = host().querySelector('table')
    expect(table?.textContent).toContain('Failed')
    expect(table?.textContent).toContain('Ready')
    expect(host().textContent).toContain('1 track on this page failed')
  })

  it('offers Clear filters when a narrowed list is empty, back to the live catalog', async () => {
    serve([])
    await open('/catalog?status=FAILED')

    expect(host().textContent).toContain('No tracks match these filters')
    buttonWith('Clear filters')?.click()
    await harness.fixture.whenStable()

    expect(TestBed.inject(Router).url).toBe('/catalog')
  })

  it('reports a failed load as an alert with Try again, and a dash in every figure', async () => {
    tracks.listMock.mockRejectedValue(new Error('down'))
    await open()

    expect(host().querySelector('[role="alert"]')?.textContent).toContain(
      'Couldn’t load the catalog',
    )
    expect(tile('Ready')?.textContent).toContain('—')
    expect(buttonWith('Try again')).toBeDefined()
  })
})

describe('CatalogPage — encrypting old tracks', () => {
  const open = async (permissions: Permission[]) => {
    const reencryption = new StubTrackReencryptionRepository()
    reencryption.countRemainingMock.mockResolvedValue(140)
    tracks = new StubTrackRepository()
    tracks.listMock.mockResolvedValue({ items: [track()], total: 1, page: 1, limit: 20 })
    TestBed.resetTestingModule()
    TestBed.configureTestingModule({
      providers: [
        ...provideTestTransloco(),
        provideZonelessChangeDetection(),
        provideRouter(routes),
        provideLocationMocks(),
        { provide: TrackRepository, useValue: tracks },
        { provide: TrackReencryptionRepository, useValue: reencryption },
        { provide: ExportRepository, useValue: new StubExportRepository() },
      ],
    })
    TestBed.inject(SessionStore).set({
      id: '3f2504e0-4f89-41d3-9a0c-0305e82c3399',
      email: 'ops@bitrate.me',
      username: 'ops',
      roleId: 'c1b1d2e3-4f5a-4b6c-8d7e-9f0a1b2c3d4e',
      roleName: 'MODERATOR',
      permissions,
    })
    const harness = await RouterTestingHarness.create()
    await harness.navigateByUrl('/catalog', CatalogPage)
    await harness.fixture.whenStable()
    return harness.routeNativeElement?.textContent
  }

  it('offers the action to an operator with tracks:reprocess', async () => {
    expect(await open(['tracks:read', 'tracks:reprocess'])).toContain('Encrypt old tracks (140)')
  })

  it('hides it from everyone else', async () => {
    expect(await open(['tracks:read'])).not.toContain('Encrypt old tracks')
  })
})
