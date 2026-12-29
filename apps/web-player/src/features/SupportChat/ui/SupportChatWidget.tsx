'use client'

import { fetchWithAuthRefresh } from '@shared/api/client'
import { useAuth } from '@shared/hooks'
import { useI18n } from '@shared/i18n'
import { ROUTES } from '@shared/routes'
import { usePathname } from 'next/navigation'
import { RemoteSupportChat } from './RemoteSupportChat'

/** Off until launch: the Privacy Policy must name the model providers first (#572). */
const enabled = process.env.NEXT_PUBLIC_SUPPORT_CHAT_ENABLED === 'true'
const apiBaseUrl = process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, '') ?? ''

/** Input of {@link SupportChatWidget}. */
export interface SupportChatWidgetProps {
  /**
   * Set by the landing, which renders the chat itself so its phone rules can lift the button
   * above the scene bar; the app-wide widget then stays off the landing.
   */
  onLanding?: boolean
  /** Extra classes for the round button, merged over its default placement. */
  triggerClassName?: string
}

/**
 * The support assistant on every page outside the player (ADR-0074, ADR-0091): inside `/main` the button
 * would cover the player bar, so the design docks it everywhere else.
 */
export function SupportChatWidget({
  onLanding = false,
  triggerClassName,
}: SupportChatWidgetProps) {
  const pathname = usePathname()
  if (!enabled) return null
  if (
    !onLanding &&
    (pathname.startsWith(ROUTES.main) || pathname === ROUTES.landing)
  ) {
    return null
  }
  return <EnabledSupportChat triggerClassName={triggerClassName} />
}

function EnabledSupportChat({
  triggerClassName,
}: Pick<SupportChatWidgetProps, 'triggerClassName'>) {
  const { locale } = useI18n()
  const { user } = useAuth()
  return (
    <RemoteSupportChat
      apiBaseUrl={apiBaseUrl}
      audience="listener"
      fetch={fetchWithAuthRefresh}
      locale={locale}
      owner={user?.id ?? 'guest'}
      triggerClassName={triggerClassName}
    />
  )
}
