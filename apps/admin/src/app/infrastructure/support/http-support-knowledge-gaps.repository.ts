import { HttpClient } from '@angular/common/http'
import { inject, Injectable } from '@angular/core'
import type { ApiSchemas } from '@bitrate/contracts/admin'
import * as z from 'zod'
import type { Page } from '@domain/shared'
import {
  type ListSupportKnowledgeGapsQuery,
  type SupportKnowledgeGap,
  type SupportKnowledgeGapOutcome,
  SupportKnowledgeGapsRepository,
} from '@domain/support'
import { contractEnum } from '../http/contract-union'
import { ADMIN_API } from '../http/api.config'
import { fetchPage } from '../http/wire-page'

type Gap = ApiSchemas['SupportKnowledgeGapEntity']

const OUTCOME = {
  ungrounded: 'ungrounded',
  'handed-off': 'handed-off',
} as const satisfies Record<Gap['outcome'], SupportKnowledgeGapOutcome>

const gapDto = z.object({
  id: z.uuid(),
  conversationId: z.uuid(),
  question: z.string().nullable(),
  reply: z.string(),
  outcome: contractEnum<Gap['outcome']>()(['ungrounded', 'handed-off']),
  channel: contractEnum<Gap['channel']>()(['web', 'telegram', 'whatsapp', 'instagram']),
  audience: contractEnum<Gap['audience']>()(['listener', 'artist']),
  locale: z.string(),
  inInbox: z.boolean(),
  createdAt: z.iso.datetime(),
})

/** `locale` stays a free string: an unknown language must still render, not fail `parse`. */
gapDto satisfies z.ZodType<Omit<Gap, 'locale'> & { locale: string }>

const gapPageDto = z.object({
  data: z.array(gapDto),
  total: z.number().int(),
  page: z.number().int(),
  limit: z.number().int(),
})

function toKnowledgeGap(dto: z.infer<typeof gapDto>): SupportKnowledgeGap {
  return { ...dto, outcome: OUTCOME[dto.outcome], createdAt: new Date(dto.createdAt) }
}

@Injectable()
export class HttpSupportKnowledgeGapsRepository extends SupportKnowledgeGapsRepository {
  private readonly http = inject(HttpClient)

  override list({
    page,
    limit,
    filter,
  }: ListSupportKnowledgeGapsQuery): Promise<Page<SupportKnowledgeGap>> {
    return fetchPage({
      http: this.http,
      url: `${ADMIN_API}/support/knowledge-gaps`,
      page,
      limit,
      filters: {
        channel: filter.channel,
        audience: filter.audience,
        locale: filter.locale,
        outcome: filter.outcome,
      },
      schema: gapPageDto,
      toDomain: toKnowledgeGap,
    })
  }
}
