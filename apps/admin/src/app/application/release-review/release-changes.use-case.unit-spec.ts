import { TestBed } from '@angular/core/testing'
import {
  type DecideReleaseChangesRequest,
  type ListReleaseChangeRequestsQuery,
  type ReleaseChange,
  ReleaseChangeRepository,
  type ReleaseChangeRequestDetail,
  type ReleaseChangeRequestRow,
} from '@domain/release-review'
import { ActionNotAllowedError, DEFAULT_PAGE_SIZE, type Page } from '@domain/shared'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import {
  DecideReleaseChangesUseCase,
  GetReleaseChangeRequestUseCase,
  ListReleaseChangeRequestsUseCase,
} from './release-changes.use-case'

const list =
  vi.fn<(query: ListReleaseChangeRequestsQuery) => Promise<Page<ReleaseChangeRequestRow>>>()
const openCount = vi.fn<() => Promise<number>>()
const getById = vi.fn<(id: string) => Promise<ReleaseChangeRequestDetail>>()
const decide = vi.fn<(input: DecideReleaseChangesRequest) => Promise<ReleaseChangeRequestDetail>>()

class StubChangeRepository extends ReleaseChangeRepository {
  override list(query: ListReleaseChangeRequestsQuery): Promise<Page<ReleaseChangeRequestRow>> {
    return list(query)
  }
  override openCount(): Promise<number> {
    return openCount()
  }
  override getById(id: string): Promise<ReleaseChangeRequestDetail> {
    return getById(id)
  }
  override decide(input: DecideReleaseChangesRequest): Promise<ReleaseChangeRequestDetail> {
    return decide(input)
  }
}

const change = (id: string, status: ReleaseChange['status'] = 'PENDING'): ReleaseChange => ({
  id,
  field: 'RELEASE_TITLE',
  recordingId: null,
  previousValue: 'First light',
  proposedValue: 'Second light',
  status,
  reason: null,
  decidedAt: null,
  reviewerUsername: null,
})

const request = (...changes: ReleaseChange[]): ReleaseChangeRequestDetail => ({
  id: 'request-1',
  message: null,
  createdAt: new Date('2026-11-12T10:00:00Z'),
  closedAt: null,
  release: {
    id: 'release-1',
    title: 'First light',
    coverUrl: null,
    status: 'RELEASED',
    artistId: 'artist-1',
    artistUsername: 'dj',
  },
  changes,
})

describe('DecideReleaseChangesUseCase', () => {
  let useCase: DecideReleaseChangesUseCase

  beforeEach(() => {
    decide.mockReset()
    decide.mockResolvedValue(request())
    TestBed.configureTestingModule({
      providers: [{ provide: ReleaseChangeRepository, useClass: StubChangeRepository }],
    })
    useCase = TestBed.inject(DecideReleaseChangesUseCase)
  })

  it('sends each outcome with trimmed reasons and comment', async () => {
    await useCase.execute({
      request: request(change('a'), change('b')),
      decisions: [
        { changeId: 'a', decision: 'APPROVE' },
        { changeId: 'b', decision: 'REJECT', reason: '  Too long  ' },
      ],
      message: '  Thanks  ',
    })

    expect(decide).toHaveBeenCalledWith({
      id: 'request-1',
      decisions: [
        { changeId: 'a', decision: 'APPROVE' },
        { changeId: 'b', decision: 'REJECT', reason: 'Too long' },
      ],
      message: 'Thanks',
    })
  })

  it('leaves out an empty comment', async () => {
    await useCase.execute({
      request: request(change('a')),
      decisions: [{ changeId: 'a', decision: 'APPROVE' }],
      message: '   ',
    })

    expect(decide).toHaveBeenCalledWith({
      id: 'request-1',
      decisions: [{ changeId: 'a', decision: 'APPROVE' }],
    })
  })

  it('sends no comment when none is given', async () => {
    await useCase.execute({
      request: request(change('a')),
      decisions: [{ changeId: 'a', decision: 'APPROVE' }],
    })

    expect(decide).toHaveBeenCalledWith({
      id: 'request-1',
      decisions: [{ changeId: 'a', decision: 'APPROVE' }],
    })
  })

  it('refuses a rejection without a reason', async () => {
    await expect(
      useCase.execute({
        request: request(change('a')),
        decisions: [{ changeId: 'a', decision: 'REJECT', reason: '  ' }],
      }),
    ).rejects.toThrow(ActionNotAllowedError)
    expect(decide).not.toHaveBeenCalled()
  })

  it('refuses a change that is no longer pending', async () => {
    await expect(
      useCase.execute({
        request: request(change('a', 'APPROVED')),
        decisions: [{ changeId: 'a', decision: 'APPROVE' }],
      }),
    ).rejects.toThrow(ActionNotAllowedError)
  })

  it('refuses an empty decision', async () => {
    await expect(useCase.execute({ request: request(change('a')), decisions: [] })).rejects.toThrow(
      ActionNotAllowedError,
    )
  })
})

describe('release change request reads', () => {
  beforeEach(() => {
    TestBed.resetTestingModule()
    TestBed.configureTestingModule({
      providers: [{ provide: ReleaseChangeRepository, useClass: StubChangeRepository }],
    })
  })

  it('lists one default-sized page of the requested queue', async () => {
    const page: Page<ReleaseChangeRequestRow> = { items: [], total: 0, page: 2, limit: 20 }
    list.mockReset().mockResolvedValue(page)

    expect(await TestBed.inject(ListReleaseChangeRequestsUseCase).execute(2, 'CLOSED')).toBe(page)
    expect(list).toHaveBeenCalledWith({ page: 2, limit: DEFAULT_PAGE_SIZE, status: 'CLOSED' })
  })

  it('counts the requests still awaiting a decision', async () => {
    openCount.mockReset().mockResolvedValue(4)

    expect(await TestBed.inject(ListReleaseChangeRequestsUseCase).openCount()).toBe(4)
  })

  it('returns the request the repository finds by id', async () => {
    const detail = request(change('a'))
    getById.mockReset().mockResolvedValue(detail)

    expect(await TestBed.inject(GetReleaseChangeRequestUseCase).execute('request-1')).toBe(detail)
    expect(getById).toHaveBeenCalledWith('request-1')
  })
})
