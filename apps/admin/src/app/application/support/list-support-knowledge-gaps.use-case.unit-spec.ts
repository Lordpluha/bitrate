import { TestBed } from '@angular/core/testing'
import { SupportKnowledgeGapsRepository } from '@domain/support'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ListSupportKnowledgeGapsUseCase } from './list-support-knowledge-gaps.use-case'

describe('ListSupportKnowledgeGapsUseCase', () => {
  const list = vi.fn()

  beforeEach(() => {
    list.mockReset().mockResolvedValue({ items: [], total: 0, page: 3, limit: 20 })
    TestBed.resetTestingModule()
    TestBed.configureTestingModule({
      providers: [{ provide: SupportKnowledgeGapsRepository, useValue: { list } }],
    })
  })

  it('asks for one page of the default size with the filter', async () => {
    await TestBed.inject(ListSupportKnowledgeGapsUseCase).execute({
      page: 3,
      filter: { channel: 'telegram', locale: 'uk' },
    })

    expect(list).toHaveBeenCalledWith({
      page: 3,
      limit: 20,
      filter: { channel: 'telegram', locale: 'uk' },
    })
  })
})
