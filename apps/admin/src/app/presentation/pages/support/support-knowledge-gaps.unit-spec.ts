import { provideLocationMocks } from '@angular/common/testing'
import { provideZonelessChangeDetection } from '@angular/core'
import { TestBed } from '@angular/core/testing'
import { provideRouter, type Routes } from '@angular/router'
import { RouterTestingHarness } from '@angular/router/testing'
import { SessionStore } from '@application/session'
import type { Page } from '@domain/shared'
import {
  type ListSupportKnowledgeGapsQuery,
  type SupportKnowledgeGap,
  SupportKnowledgeGapsRepository,
} from '@domain/support'
import { provideTestTransloco } from '@testing/transloco'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { SupportKnowledgeGaps } from './support-knowledge-gaps'

const routes: Routes = [{ path: 'support/knowledge-gaps', component: SupportKnowledgeGaps }]

const gap = (overrides: Partial<SupportKnowledgeGap> = {}): SupportKnowledgeGap => ({
  id: '0193a5b2-0000-7000-8000-000000000001',
  conversationId: '0193a5b2-0000-7000-8000-0000000000c1',
  question: 'Where are the lyrics?',
  reply: 'I could not find that. Would you like to talk to a person?',
  outcome: 'ungrounded',
  channel: 'telegram',
  audience: 'listener',
  locale: 'uk',
  inInbox: false,
  createdAt: new Date('2026-12-13T10:00:00Z'),
  ...overrides,
})

const page = (items: SupportKnowledgeGap[]): Page<SupportKnowledgeGap> => ({
  items,
  total: items.length,
  page: 1,
  limit: 20,
})

describe('SupportKnowledgeGaps', () => {
  let harness: RouterTestingHarness
  const list = vi.fn<(query: ListSupportKnowledgeGapsQuery) => Promise<Page<SupportKnowledgeGap>>>()
  const host = () => harness.routeNativeElement as HTMLElement

  async function open(url: string) {
    await harness.navigateByUrl(url, SupportKnowledgeGaps)
    await harness.fixture.whenStable()
  }

  beforeEach(async () => {
    list.mockReset()
    TestBed.resetTestingModule()
    TestBed.configureTestingModule({
      providers: [
        ...provideTestTransloco(),
        provideZonelessChangeDetection(),
        provideRouter(routes),
        provideLocationMocks(),
        { provide: SupportKnowledgeGapsRepository, useValue: { list } },
      ],
    })
    TestBed.inject(SessionStore).set({
      id: '3f2504e0-4f89-41d3-9a0c-0305e82c3399',
      email: 'ops@bitrate.me',
      username: 'ops',
      roleId: 'c1b1d2e3-4f5a-4b6c-8d7e-9f0a1b2c3d4e',
      roleName: 'MODERATOR',
      permissions: ['support:read'],
    })
    harness = await RouterTestingHarness.create()
  })

  it('lists each question with the reply, and links only conversations in the inbox', async () => {
    const handedOff = gap({
      id: '0193a5b2-0000-7000-8000-000000000002',
      conversationId: '0193a5b2-0000-7000-8000-0000000000c2',
      question: null,
      outcome: 'handed-off',
      inInbox: true,
    })
    list.mockResolvedValue(page([gap(), handedOff]))

    await open('/support/knowledge-gaps')

    expect(list).toHaveBeenCalledWith({ page: 1, limit: 20, filter: {} })
    const text = host().textContent ?? ''
    expect(text).toContain('Where are the lyrics?')
    expect(text).toContain('I could not find that.')
    expect(text).toContain('No article found')
    expect(text).toContain('Passed to a person')
    expect(text).toContain('The question is no longer stored')
    const links = host().querySelectorAll<HTMLAnchorElement>('a[href^="/support/"]')
    expect([...links].map((link) => link.getAttribute('href'))).toEqual([
      `/support/${handedOff.conversationId}`,
    ])
  })

  it('reads every filter from the URL', async () => {
    list.mockResolvedValue(page([]))

    await open('/support/knowledge-gaps?channel=web&audience=artist&locale=pl&page=2')

    expect(list).toHaveBeenCalledWith({
      page: 2,
      limit: 20,
      filter: { channel: 'web', audience: 'artist', locale: 'pl' },
    })
    expect(host().textContent).toContain('No questions match these filters')
  })

  it('says there are no gaps when nothing is filtered', async () => {
    list.mockResolvedValue(page([]))

    await open('/support/knowledge-gaps')

    expect(host().textContent).toContain('No gaps yet')
  })
})
