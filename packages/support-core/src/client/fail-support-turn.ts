import type { ChatStatus, SupportChatState } from './chat-state.js'
import { withoutDraft } from './without-draft.js'

/**
 * A request failed before streaming. `status` is its HTTP status, or `undefined` when no
 * response arrived; `online` is the browser's view of its own connection. No response while
 * online, or a 5xx, means the support service is down, so the chat says it is temporarily
 * unavailable instead of blaming the user's connection.
 */
export function failSupportTurn(
  state: SupportChatState,
  status: number | undefined,
  online = true,
): SupportChatState {
  return { status: failureStatus(status, online), messages: withoutDraft(state.messages) }
}

function failureStatus(status: number | undefined, online: boolean): ChatStatus {
  if (status === undefined) return online ? 'unavailable' : 'offline'
  if (status === 429) return 'limited'
  return status >= 500 ? 'unavailable' : 'error'
}
