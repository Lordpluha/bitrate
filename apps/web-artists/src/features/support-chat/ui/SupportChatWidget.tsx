import { apiBaseUrl } from '@shared/api/fetchClient'
import { useAuthContext } from '@shared/hooks'
import { useI18n } from '@shared/i18n'
import {
  setSupportChatOpen,
  supportChatEnabled,
  useSupportChatPanel,
} from '../model/supportChatPanel'
import { RemoteSupportChat } from './RemoteSupportChat'
import { SupportChatUnavailable } from './SupportChatUnavailable'

/** The support assistant on every page of the artist portal (ADR-0074, ADR-0091). */
export function SupportChatWidget() {
  if (!supportChatEnabled) return null
  return <EnabledSupportChat />
}

function EnabledSupportChat() {
  const { locale } = useI18n()
  const { artist } = useAuthContext()
  const { open } = useSupportChatPanel()
  return (
    <RemoteSupportChat
      apiBaseUrl={apiBaseUrl}
      audience="artist"
      errorFallback={<SupportChatUnavailable />}
      locale={locale}
      onOpenChange={(event) => setSupportChatOpen(event.open)}
      open={open}
      owner={artist?.id ?? 'guest'}
    />
  )
}
