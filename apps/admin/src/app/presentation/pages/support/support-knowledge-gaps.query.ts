import { coveringTuple } from '@domain/shared'
import type {
  SupportAudience,
  SupportChannel,
  SupportKnowledgeGapOutcome,
  SupportLocale,
} from '@domain/support'
import { createQueryCodec, enumParam, intParam, type QueryCodec } from '@presentation/state'
import { SUPPORT_AUDIENCES, SUPPORT_CHANNELS } from './support-inbox.query'

export const SUPPORT_LOCALES = coveringTuple<SupportLocale>()(['en', 'uk', 'pl'])

export const KNOWLEDGE_GAP_OUTCOMES = coveringTuple<SupportKnowledgeGapOutcome>()([
  'ungrounded',
  'handed-off',
])

export type SupportKnowledgeGapsQuery = {
  outcome: SupportKnowledgeGapOutcome | null
  channel: SupportChannel | null
  audience: SupportAudience | null
  locale: SupportLocale | null
  page: number
}

/** Everything by default, newest first: the page shows what users ask now. */
export const supportKnowledgeGapsQueryCodec: QueryCodec<SupportKnowledgeGapsQuery> =
  createQueryCodec<SupportKnowledgeGapsQuery>({
    defaults: { outcome: null, channel: null, audience: null, locale: null, page: 1 },
    fields: {
      outcome: {
        param: 'outcome',
        codec: enumParam({ members: KNOWLEDGE_GAP_OUTCOMES, default: null }),
      },
      channel: { param: 'channel', codec: enumParam({ members: SUPPORT_CHANNELS, default: null }) },
      audience: {
        param: 'audience',
        codec: enumParam({ members: SUPPORT_AUDIENCES, default: null }),
      },
      locale: { param: 'locale', codec: enumParam({ members: SUPPORT_LOCALES, default: null }) },
      page: { param: 'page', codec: intParam(1) },
    },
  })
