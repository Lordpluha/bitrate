import { inject, Injectable } from '@angular/core'
import { DEFAULT_PAGE_SIZE, type Page } from '@domain/shared'
import {
  type SupportKnowledgeGap,
  type SupportKnowledgeGapFilter,
  SupportKnowledgeGapsRepository,
} from '@domain/support'

export type ListSupportKnowledgeGapsInput = {
  page: number
  filter?: SupportKnowledgeGapFilter
}

@Injectable({ providedIn: 'root' })
export class ListSupportKnowledgeGapsUseCase {
  private readonly gaps = inject(SupportKnowledgeGapsRepository)

  execute({
    page,
    filter = {},
  }: ListSupportKnowledgeGapsInput): Promise<Page<SupportKnowledgeGap>> {
    return this.gaps.list({ page, limit: DEFAULT_PAGE_SIZE, filter })
  }
}
