import type { SupportChatContract } from '@bitrate/support-core/client'
import type { SupportChatLabels } from '@bitrate/ui-react'
import type { ChatMessages } from './chat-messages'
import { en } from './en'
import { pl } from './pl'
import { uk } from './uk'

type ChatProps = SupportChatContract['props']

const messages: Record<string, ChatMessages> = { en, pl, uk }

/**
 * Texts for the widget. English covers a locale this build does not know: a host deployed later
 * may already offer one more.
 */
export function chatLabels(
  locale: ChatProps['locale'],
  audience: ChatProps['audience'],
): SupportChatLabels {
  const { emptyDescription, ...labels } = messages[locale] ?? en
  return { ...labels, emptyDescription: emptyDescription[audience] }
}
