import type { Audience, Locale } from '../domain.js'

/**
 * Contract of the support chat microfrontend (`apps/support-chat`, ADR-0091). Web apps load it
 * from its own origin at runtime, so a change here must stay compatible with hosts and chats
 * that are already deployed: add optional props, never rename or remove one.
 */
export interface SupportChatContract {
  props: {
    /** Who asks: selects the prompt and the knowledge on the API. */
    audience: Audience
    locale: Locale
    /** Account id, or `guest`: a saved conversation is never shown to anyone else on this browser. */
    owner: string
    /** API origin, e.g. `https://api.bitrate.me`. */
    apiBaseUrl: string
    /** The host's `fetch` that refreshes an expired session; the browser's own by default. */
    fetch?: typeof fetch
    /** Whether the panel is open. Without it the chat opens and closes on its own. */
    open?: boolean
    /** Extra classes of the round button, defined by the host's stylesheet. */
    triggerClassName?: string
  }
  events: {
    /** The user opened or closed the panel. */
    openChange: { open: boolean }
  }
}
