import { provideHttpClient } from '@angular/common/http'
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing'
import { TestBed } from '@angular/core/testing'
import { ResourceNotFoundError } from '@domain/shared'
import { SupportInboxRepository } from '@domain/support'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { ADMIN_API } from '../http/api.config'
import { HttpSupportInboxRepository } from './http-support-inbox.repository'
import { CONVERSATION_RESPONSE, ITEM_RESPONSE } from './support.mapper.fixture'

const BASE = `${ADMIN_API}/support/conversations`
const ID = ITEM_RESPONSE.id

describe('HttpSupportInboxRepository', () => {
  let repository: SupportInboxRepository
  let http: HttpTestingController

  beforeEach(() => {
    TestBed.resetTestingModule()
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: SupportInboxRepository, useClass: HttpSupportInboxRepository },
      ],
    })

    repository = TestBed.inject(SupportInboxRepository)
    http = TestBed.inject(HttpTestingController)
  })

  afterEach(() => http.verify())

  it('lists a page with the chosen filters and maps its items', async () => {
    const listed = repository.list({ page: 2, limit: 10, filter: { channel: 'telegram' } })

    const request = http.expectOne((req) => req.url === BASE)
    expect(request.request.params.get('page')).toBe('2')
    expect(request.request.params.get('limit')).toBe('10')
    expect(request.request.params.get('channel')).toBe('telegram')
    expect(request.request.params.has('status')).toBe(false)
    request.flush({ data: [ITEM_RESPONSE], total: 1, page: 2, limit: 10 })

    const page = await listed
    expect(page).toMatchObject({ total: 1, page: 2, limit: 10 })
    expect(page.items[0]).toMatchObject({ id: ID, channel: 'telegram' })
  })

  it('loads one conversation with its history', async () => {
    const loaded = repository.getById(ID)

    http.expectOne(`${BASE}/${ID}`).flush(CONVERSATION_RESPONSE)

    const conversation = await loaded
    expect(conversation.id).toBe(ID)
    expect(conversation.messages).toHaveLength(1)
  })

  it('maps a 404 on load to ResourceNotFoundError and passes any other failure through', async () => {
    const missing = repository.getById(ID)
    http.expectOne(`${BASE}/${ID}`).flush(null, { status: 404, statusText: 'Not Found' })
    await expect(missing).rejects.toBeInstanceOf(ResourceNotFoundError)

    const broken = repository.getById(ID)
    http.expectOne(`${BASE}/${ID}`).flush(null, { status: 500, statusText: 'Server Error' })
    const error = await broken.catch((caught: unknown) => caught)
    expect(error).toBeDefined()
    expect(error).not.toBeInstanceOf(ResourceNotFoundError)
  })

  it('posts a reply with its text and maps the updated conversation', async () => {
    const replied = repository.reply({ id: ID, text: 'We reset your session.' })

    const request = http.expectOne(`${BASE}/${ID}/messages`)
    expect(request.request.method).toBe('POST')
    expect(request.request.body).toEqual({ text: 'We reset your session.' })
    request.flush(CONVERSATION_RESPONSE)

    await expect(replied).resolves.toMatchObject({ id: ID })
  })

  it('resolves a conversation and maps the updated one', async () => {
    const resolved = repository.resolve(ID)

    const request = http.expectOne(`${BASE}/${ID}/resolve`)
    expect(request.request.method).toBe('POST')
    request.flush({
      ...CONVERSATION_RESPONSE,
      ticket: {
        ...CONVERSATION_RESPONSE.ticket,
        status: 'resolved',
        resolvedAt: '2026-09-02T08:00:00.000Z',
      },
    })

    await expect(resolved).resolves.toMatchObject({ id: ID, ticket: { status: 'resolved' } })
  })
})
