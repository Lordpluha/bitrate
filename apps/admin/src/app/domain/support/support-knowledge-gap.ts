import type { Page, PageRequest } from '../shared/page'
import type { SupportAudience, SupportChannel } from './support-conversation'

/** `ungrounded`: the assistant answered without sources; `handed-off`: it passed the user on. */
export type SupportKnowledgeGapOutcome = 'ungrounded' | 'handed-off'

/** A question the assistant could not answer from the help articles. */
export type SupportKnowledgeGap = {
  id: string
  conversationId: string
  /** The user's message before the reply; null when it is gone. */
  question: string | null
  reply: string
  outcome: SupportKnowledgeGapOutcome
  channel: SupportChannel
  audience: SupportAudience
  locale: string
  /** The inbox opens only conversations with a ticket, so only those link there. */
  inInbox: boolean
  createdAt: Date
}

export type SupportKnowledgeGapFilter = {
  channel?: SupportChannel
  audience?: SupportAudience
  locale?: SupportLocale
  outcome?: SupportKnowledgeGapOutcome
}

export type SupportLocale = 'en' | 'uk' | 'pl'

export type ListSupportKnowledgeGapsQuery = PageRequest & {
  filter: SupportKnowledgeGapFilter
}

/** The port the knowledge gaps page reads from. */
export abstract class SupportKnowledgeGapsRepository {
  abstract list(query: ListSupportKnowledgeGapsQuery): Promise<Page<SupportKnowledgeGap>>
}
