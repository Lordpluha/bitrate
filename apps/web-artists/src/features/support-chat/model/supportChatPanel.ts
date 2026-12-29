import { useSyncExternalStore } from 'react'

/** Off until launch: the Privacy Policy must name the model providers first (#572). */
export const supportChatEnabled =
  import.meta.env.VITE_SUPPORT_CHAT_ENABLED === 'true'

/** The panel's state, shared by the chat in the root layout and the buttons that open it. */
interface SupportChatPanel {
  open: boolean
  /** `false` once the chat failed to load; its address may be down while the portal works. */
  available: boolean
}

const closed: SupportChatPanel = { open: false, available: supportChatEnabled }
let panel = closed
const listeners = new Set<() => void>()

function update(next: SupportChatPanel) {
  panel = next
  for (const listener of listeners) listener()
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

/** Opens or closes the chat. */
export function setSupportChatOpen(open: boolean) {
  update({ ...panel, open })
}

/** Records that the chat could not be loaded, so buttons offer something else. */
export function markSupportChatUnavailable() {
  update({ open: false, available: false })
}

/** The current state of the chat panel. */
export function useSupportChatPanel(): SupportChatPanel {
  return useSyncExternalStore(
    subscribe,
    () => panel,
    () => closed,
  )
}
