import { provideHttpClient } from '@angular/common/http'
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing'
import { TestBed } from '@angular/core/testing'
import { SupportKnowledgeGapsRepository } from '@domain/support'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { ADMIN_API } from '../http/api.config'
import { HttpSupportKnowledgeGapsRepository } from './http-support-knowledge-gaps.repository'

const BASE = `${ADMIN_API}/support/knowledge-gaps`

const row = (id: string, outcome: 'ungrounded' | 'handed-off', inInbox: boolean) => ({
  id,
  conversationId: '0193a5b2-0000-7000-8000-0000000000c1',
  question: outcome === 'ungrounded' ? 'Where are the lyrics?' : null,
  reply: 'I could not find that.',
  outcome,
  channel: 'telegram',
  audience: 'artist',
  locale: 'uk',
  inInbox,
  createdAt: '2026-12-13T10:00:00.000Z',
})

describe('HttpSupportKnowledgeGapsRepository', () => {
  let repository: SupportKnowledgeGapsRepository
  let http: HttpTestingController

  beforeEach(() => {
    TestBed.resetTestingModule()
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: SupportKnowledgeGapsRepository, useClass: HttpSupportKnowledgeGapsRepository },
      ],
    })
    repository = TestBed.inject(SupportKnowledgeGapsRepository)
    http = TestBed.inject(HttpTestingController)
  })

  afterEach(() => http.verify())

  it('sends the filters and maps every row of the page', async () => {
    const page = repository.list({
      page: 2,
      limit: 20,
      filter: { channel: 'telegram', audience: 'artist', locale: 'uk', outcome: 'handed-off' },
    })

    const request = http.expectOne((candidate) => candidate.url === BASE)
    expect(request.request.params.get('page')).toBe('2')
    expect(request.request.params.get('channel')).toBe('telegram')
    expect(request.request.params.get('audience')).toBe('artist')
    expect(request.request.params.get('locale')).toBe('uk')
    expect(request.request.params.get('outcome')).toBe('handed-off')
    const first = '0193a5b2-0000-7000-8000-000000000001'
    const second = '0193a5b2-0000-7000-8000-000000000002'
    request.flush({
      data: [row(first, 'ungrounded', false), row(second, 'handed-off', true)],
      total: 21,
      page: 2,
      limit: 20,
    })

    const result = await page
    expect(result.total).toBe(21)
    expect(result.items).toEqual([
      {
        ...row(first, 'ungrounded', false),
        createdAt: new Date('2026-12-13T10:00:00.000Z'),
      },
      { ...row(second, 'handed-off', true), createdAt: new Date('2026-12-13T10:00:00.000Z') },
    ])
  })

  it('sends no filter the operator did not set', async () => {
    const page = repository.list({ page: 1, limit: 20, filter: {} })

    const request = http.expectOne((candidate) => candidate.url === BASE)
    expect(request.request.params.keys().sort()).toEqual(['limit', 'page'])
    request.flush({ data: [], total: 0, page: 1, limit: 20 })
    await page
  })

  it('rejects a row with an outcome the page cannot show', async () => {
    const page = repository.list({ page: 1, limit: 20, filter: {} })

    http
      .expectOne((candidate) => candidate.url === BASE)
      .flush({
        data: [
          {
            ...row('0193a5b2-0000-7000-8000-000000000003', 'ungrounded', false),
            outcome: 'answered',
          },
        ],
        total: 1,
        page: 1,
        limit: 20,
      })

    await expect(page).rejects.toThrow()
  })
})
