import type { SupportMessage } from '../generated/prisma/client.js'

type HistoryMessage = Pick<SupportMessage, 'id' | 'role' | 'outcome'>

/**
 * The user messages that brought an operator in, oldest first: for each handoff, the user's
 * latest message before it, or, when the handoff accepts the offer of a reply without sources
 * ("yes"), the question behind that reply. Same rule as the knowledge gaps list.
 */
export function handoffQuestionIds(history: readonly HistoryMessage[]): string[] {
  const ids = new Set<string>()
  let lastQuestion: string | null = null
  let previousReply: { outcome: HistoryMessage['outcome']; question: string | null } | null = null
  for (const message of history) {
    if (message.role === 'USER') {
      lastQuestion = message.id
      continue
    }
    if (message.role !== 'ASSISTANT') continue
    if (message.outcome === 'HANDED_OFF') {
      const question =
        previousReply?.outcome === 'UNGROUNDED' ? previousReply.question : lastQuestion
      if (question) ids.add(question)
    }
    previousReply = { outcome: message.outcome, question: lastQuestion }
  }
  return [...ids]
}
