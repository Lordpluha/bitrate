import { setSupportChatOpen, useSupportChatPanel } from '@features/support-chat'
import { useWorkspaceActions } from '@features/workspace-actions'
import { useI18n } from '@shared/i18n'

export function DashboardSupport({ onOpen }: { onOpen?: () => void }) {
  const { openAction } = useWorkspaceActions()
  const { available } = useSupportChatPanel()
  const { t } = useI18n()
  return (
    <button
      className="artist-workspace-support min-h-8 px-3 text-left text-[0.8125rem] font-normal text-text-secondary hover:text-foreground focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
      onClick={() => {
        onOpen?.()
        if (available) setSupportChatOpen(true)
        else openAction('support')
      }}
      type="button"
    >
      {t('shell.support')}
    </button>
  )
}
