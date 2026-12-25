import { provideLocationMocks } from '@angular/common/testing'
import { provideZonelessChangeDetection } from '@angular/core'
import { TestBed } from '@angular/core/testing'
import { provideRouter, Router, type Routes } from '@angular/router'
import { RouterTestingHarness } from '@angular/router/testing'
import { SessionStore } from '@application/session'
import type { Permission } from '@domain/access'
import { type ModerationReport, ModerationReportRepository } from '@domain/moderation'
import { ExportRepository } from '@domain/export'
import { FileSaver } from '@presentation/components'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ModerationQueue } from './moderation'
import { provideTestTransloco } from '@testing/transloco'
import { StubExportRepository } from '@testing/export'
import { moderationReport, StubReportRepository } from '@testing/moderation'

const FIRST = '3f2504e0-4f89-41d3-9a0c-0305e82c3301'
const SECOND = '3f2504e0-4f89-41d3-9a0c-0305e82c3302'

function report(overrides: Partial<ModerationReport> = {}): ModerationReport {
  return moderationReport({
    reporterId: '3f2504e0-4f89-41d3-9a0c-0305e82c3310',
    entityType: 'track',
    entityId: '3f2504e0-4f89-41d3-9a0c-0305e82c3320',
    ...overrides,
  })
}

let reports: StubReportRepository
let exporter: StubExportRepository

const routes: Routes = [{ path: 'moderation', component: ModerationQueue }]

describe('ModerationQueue — batch actions', () => {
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
    reports = new StubReportRepository()
    exporter = new StubExportRepository()
    reports.listMock.mockResolvedValue({
      items: [report({ id: FIRST }), report({ id: SECOND, reason: 'Spam' })],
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
        { provide: ModerationReportRepository, useValue: reports },
        { provide: ExportRepository, useValue: exporter },
      ],
    })
    harness = await RouterTestingHarness.create()
  })

  it('offers no checkboxes to an operator without reports:advance', async () => {
    operator(['reports:read'])
    await harness.navigateByUrl('/moderation', ModerationQueue)
    await harness.fixture.whenStable()

    expect(host().querySelectorAll('input[type="checkbox"]')).toHaveLength(0)
    expect(bar()).toBeNull()
  })

  it('shows Resolve and Dismiss in the bar once rows are selected', async () => {
    operator(['reports:read', 'reports:advance'])
    await harness.navigateByUrl('/moderation', ModerationQueue)
    await harness.fixture.whenStable()

    host()
      .querySelector<HTMLInputElement>('input[aria-label="Select all reports on this page"]')
      ?.click()
    await harness.fixture.whenStable()

    expect(bar()?.textContent).toContain('2 reports selected')
    expect(button(bar(), 'Resolve')).toBeDefined()
    expect(button(bar(), 'Dismiss')).toBeDefined()
  })

  it('dismisses the selected reports after one confirm and summarises each row', async () => {
    operator(['reports:read', 'reports:advance'])
    reports.dismissManyMock.mockResolvedValue({
      items: [
        { id: FIRST, outcome: 'succeeded' },
        { id: SECOND, outcome: 'failed', failure: { code: 'NOT_FOUND', message: 'Report gone' } },
      ],
      succeeded: 1,
      failed: 1,
    })
    await harness.navigateByUrl('/moderation', ModerationQueue)
    await harness.fixture.whenStable()
    host()
      .querySelector<HTMLInputElement>('input[aria-label="Select all reports on this page"]')
      ?.click()
    await harness.fixture.whenStable()

    button(bar(), 'Dismiss')?.click()
    await harness.fixture.whenStable()
    const confirm = dialog()
    expect(confirm?.querySelectorAll('li')).toHaveLength(2)
    expect(reports.dismissManyMock).not.toHaveBeenCalled()

    button(confirm, 'Dismiss reports')?.click()
    await harness.fixture.whenStable()

    expect(reports.dismissManyMock).toHaveBeenCalledWith([FIRST, SECOND])
    expect(reports.resolveManyMock).not.toHaveBeenCalled()
    expect(dialog()?.textContent).toContain('1 succeeded, 1 failed')
    expect(dialog()?.textContent).toContain('Report gone')
  })
})

describe('ModerationQueue — CSV export', () => {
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
    reports = new StubReportRepository()
    exporter = new StubExportRepository()
    reports.listMock.mockResolvedValue({ items: [report()], total: 1, page: 1, limit: 20 })
    exporter.exportReportsMock.mockResolvedValue({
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
        { provide: ModerationReportRepository, useValue: reports },
        { provide: ExportRepository, useValue: exporter },
        { provide: FileSaver, useValue: { save: vi.fn() } },
      ],
    })
    harness = await RouterTestingHarness.create()
  })

  it('offers no export to an operator without reports:export', async () => {
    operator(['reports:read'])
    await harness.navigateByUrl('/moderation', ModerationQueue)
    await harness.fixture.whenStable()

    expect(exportButton()).toBeUndefined()
  })

  it('offers the export to an operator with reports:export', async () => {
    operator(['reports:read', 'reports:export'])
    await harness.navigateByUrl('/moderation', ModerationQueue)
    await harness.fixture.whenStable()

    expect(exportButton()).toBeDefined()
  })

  it('exports the filters and sort in the URL, not the loaded page', async () => {
    operator(['reports:read', 'reports:export'])
    await harness.navigateByUrl('/moderation?sort=status&dir=asc&page=2', ModerationQueue)
    await harness.fixture.whenStable()

    exportButton()?.click()
    await harness.fixture.whenStable()

    expect(exporter.exportReportsMock).toHaveBeenCalledTimes(1)
    expect(exporter.exportReportsMock).toHaveBeenCalledWith(
      expect.objectContaining({ sort: { field: 'status', direction: 'asc' } }),
    )
  })
})

describe('ModerationQueue — figures and states', () => {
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
  const open = async (url = '/moderation') => {
    await harness.navigateByUrl(url, ModerationQueue)
    await harness.fixture.whenStable()
  }

  beforeEach(async () => {
    reports = new StubReportRepository()
    exporter = new StubExportRepository()
    TestBed.resetTestingModule()
    TestBed.configureTestingModule({
      providers: [
        ...provideTestTransloco(),
        provideZonelessChangeDetection(),
        provideRouter(routes),
        provideLocationMocks(),
        { provide: ModerationReportRepository, useValue: reports },
        { provide: ExportRepository, useValue: exporter },
      ],
    })
    TestBed.inject(SessionStore).set({
      id: '3f2504e0-4f89-41d3-9a0c-0305e82c3399',
      email: 'ops@bitrate.me',
      username: 'ops',
      roleId: 'c1b1d2e3-4f5a-4b6c-8d7e-9f0a1b2c3d4e',
      roleName: 'MODERATOR',
      permissions: ['reports:read'],
    })
    harness = await RouterTestingHarness.create()
  })

  it('counts the open and in-review reports above the queue', async () => {
    reports.listMock.mockImplementation(({ limit, filter }) =>
      Promise.resolve({
        items: [report()],
        total: limit === 1 ? (filter.status === 'OPEN' ? 12 : 4) : 1,
        page: 1,
        limit: limit ?? 20,
      }),
    )
    await open()

    expect(tile('Open')?.textContent).toContain('12')
    expect(tile('Open')?.textContent).toContain('Oldest')
    expect(tile('Reviewing')?.textContent).toContain('4')
  })

  it('shows a dash, not a zero, when the figures cannot be read', async () => {
    reports.listMock.mockImplementation(({ limit }) =>
      limit === 1
        ? Promise.reject(new Error('down'))
        : Promise.resolve({ items: [report()], total: 1, page: 1, limit: limit ?? 20 }),
    )
    await open()

    expect(tile('Open')?.textContent).toContain('—')
  })

  it('offers Clear filters when a narrowed view is empty, and returns to the open queue', async () => {
    reports.listMock.mockImplementation(({ limit }) =>
      Promise.resolve({ items: [], total: 0, page: 1, limit: limit ?? 20 }),
    )
    await open('/moderation?status=RESOLVED')

    expect(host().textContent).toContain('No reports match these filters')
    buttonWith('Clear filters')?.click()
    await harness.fixture.whenStable()

    expect(TestBed.inject(Router).url).toBe('/moderation')
  })

  it('says the queue is clear when the default view is empty', async () => {
    reports.listMock.mockImplementation(({ limit }) =>
      Promise.resolve({ items: [], total: 0, page: 1, limit: limit ?? 20 }),
    )
    await open()

    expect(host().textContent).toContain('The queue is clear')
    expect(buttonWith('Clear filters')).toBeUndefined()
  })

  it('reports a failed load as an alert whose Try again loads the queue again', async () => {
    reports.listMock.mockRejectedValue(new Error('down'))
    await open()

    expect(host().querySelector('[role="alert"]')?.textContent).toContain('Couldn’t load the queue')
    reports.listMock.mockReset()
    reports.listMock.mockImplementation(({ limit }) =>
      Promise.resolve({ items: [report()], total: 1, page: 1, limit: limit ?? 20 }),
    )
    buttonWith('Try again')?.click()
    await harness.fixture.whenStable()

    expect(host().querySelector('[role="alert"]')).toBeNull()
    expect(host().querySelector('table')?.textContent).toContain('Copyright')
  })
})
