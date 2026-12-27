import type { ModelMessage as AiModelMessage, SystemModelMessage } from 'ai'

/** A 5-minute Anthropic cache entry; every read refreshes it, so a live chat keeps it warm. */
const EPHEMERAL = { anthropic: { cacheControl: { type: 'ephemeral' as const } } }

/** The instructions and messages of one model step. */
export interface CachedPrompt {
  instructions: SystemModelMessage
  messages: AiModelMessage[]
}

/**
 * The prompt with Anthropic cache breakpoints, other providers' unchanged. One breakpoint
 * ends the system prompt (and the tools before it), shared by every conversation in one
 * language and audience. The other ends the latest user message: the step that searches
 * writes everything up to it, the step that answers from the results reads it back, and so
 * does the next message of the chat. Retrieved articles after it differ per question and
 * are never marked, since writing them would cost more than it saves.
 */
export function toCachedPrompt(
  provider: string,
  system: string,
  messages: readonly AiModelMessage[],
): CachedPrompt {
  if (provider !== 'anthropic') {
    return { instructions: { role: 'system', content: system }, messages: [...messages] }
  }
  const lastUser = messages.findLastIndex((message) => message.role === 'user')
  return {
    instructions: { role: 'system', content: system, providerOptions: EPHEMERAL },
    messages: messages.map((message, index) =>
      index === lastUser ? { ...message, providerOptions: EPHEMERAL } : message,
    ),
  }
}
