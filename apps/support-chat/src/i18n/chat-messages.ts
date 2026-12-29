import type { SupportChatContract } from '@bitrate/support-core/client'
import type { SupportChatLabels } from '@bitrate/ui-react'

type Audience = SupportChatContract['props']['audience']

/** Texts of the chat in one language; only the introduction depends on who is asking. */
export type ChatMessages = Omit<SupportChatLabels, 'emptyDescription'> & {
  emptyDescription: Record<Audience, string>
}
