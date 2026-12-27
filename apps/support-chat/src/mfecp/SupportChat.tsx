import type { SupportChatContract } from '@bitrate/support-core/client'
import { SupportChat as SupportChatPanel } from '@bitrate/ui-react'
import type { ContractProps } from '@lordpluha/mfecp-react/remote'
import { useEffect, useState } from 'react'
import { chatLabels } from '../i18n/chat-labels'
import { useSupportChat } from '../model/use-support-chat'
import '../styles.css'

/** Props of {@link SupportChat}: the public contract plus its event handlers. */
export type SupportChatProps = ContractProps<SupportChatContract>

/** The support assistant (ADR-0074) as the web apps embed it: a round button with a panel. */
export function SupportChat({
  open: hostOpen,
  onOpenChange,
  triggerClassName,
  ...conversation
}: SupportChatProps) {
  const [ownOpen, setOwnOpen] = useState(false)
  const open = hostOpen ?? ownOpen
  const { messages, restore, send, status } = useSupportChat(conversation)

  // The host may open the panel too, so the saved conversation follows the state, not the click.
  useEffect(() => {
    if (open) void restore()
  }, [open, restore])

  return (
    <SupportChatPanel
      labels={chatLabels(conversation.locale, conversation.audience)}
      messages={messages}
      onOpenChange={(next) => {
        setOwnOpen(next)
        onOpenChange?.({ open: next })
      }}
      onSend={(text) => void send(text)}
      open={open}
      status={status}
      triggerClassName={triggerClassName}
    />
  )
}
