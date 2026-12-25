import { TestBed } from '@angular/core/testing'
import { type AuditEntry, AuditRepository, type ListAuditEntriesQuery } from '@domain/audit'
import { DEFAULT_PAGE_SIZE, type Page } from '@domain/shared'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ListAuditEntriesUseCase } from './list-audit-entries.use-case'

const list = vi.fn<(query: ListAuditEntriesQuery) => Promise<Page<AuditEntry>>>()

class StubAuditRepository extends AuditRepository {
  override list(query: ListAuditEntriesQuery): Promise<Page<AuditEntry>> {
    return list(query)
  }
}

function entry(): AuditEntry {
  return {
    id: '3f2504e0-4f89-41d3-9a0c-0305e82c3301',
    action: 'artist.deactivate',
    entityType: 'artist',
    entityId: '9f2504e0-4f89-41d3-9a0c-0305e82c3302',
    actorUsername: 'ops',
    ipAddress: null,
    createdAt: new Date('2026-09-01T09:59:00.000Z'),
  }
}

function create(): ListAuditEntriesUseCase {
  TestBed.resetTestingModule()
  TestBed.configureTestingModule({
    providers: [{ provide: AuditRepository, useClass: StubAuditRepository }],
  })
  return TestBed.inject(ListAuditEntriesUseCase)
}

describe('ListAuditEntriesUseCase', () => {
  beforeEach(() => {
    list.mockReset()
  })

  it('lists a page of entries with the default page size and the given filter', async () => {
    const listed: Page<AuditEntry> = {
      items: [entry()],
      total: 64,
      page: 4,
      limit: DEFAULT_PAGE_SIZE,
    }
    list.mockResolvedValue(listed)

    const result = await create().execute({ page: 4, filter: { entityType: 'artist' } })

    expect(result).toBe(listed)
    expect(list).toHaveBeenCalledWith({
      page: 4,
      limit: DEFAULT_PAGE_SIZE,
      filter: { entityType: 'artist' },
    })
  })

  it('lists entries with an empty filter when none is given', async () => {
    list.mockResolvedValue({ items: [], total: 0, page: 1, limit: DEFAULT_PAGE_SIZE })

    await create().execute({ page: 1 })

    expect(list).toHaveBeenCalledWith({ page: 1, limit: DEFAULT_PAGE_SIZE, filter: {} })
  })
})
