import {
  applySupportEvent,
  chatStateFromView,
  createSupportClient,
  EMPTY_CHAT_STATE,
  failSupportTurn,
  type SupportChatContract,
  type SupportChatState,
  SupportClientError,
  startSupportTurn,
  watchOperatorReplies,
} from '@bitrate/support-core/client'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  clearSupportSession,
  readSupportSession,
  type SupportSession,
  saveSupportSession,
} from './support-session'

/** Input of {@link useSupportChat}: the part of the contract that concerns the conversation. */
export type UseSupportChatInput = Pick<
  SupportChatContract['props'],
  'apiBaseUrl' | 'audience' | 'fetch' | 'locale' | 'owner'
>

/**
 * The support conversation: restores the saved one when the panel first opens, starts one with
 * the first message, and streams each reply into the chat state.
 */
export function useSupportChat({
  apiBaseUrl,
  audience,
  fetch: hostFetch,
  locale,
  owner,
}: UseSupportChatInput) {
  const client = useMemo(
    () => createSupportClient({ baseUrl: apiBaseUrl, ...(hostFetch ? { fetch: hostFetch } : {}) }),
    [apiBaseUrl, hostFetch],
  )
  const [state, setState] = useState<SupportChatState>(EMPTY_CHAT_STATE)
  const session = useRef<SupportSession | undefined>(undefined)
  const restored = useRef(false)

  // Sign-out or another account on this browser: drop the previous owner's chat.
  useEffect(() => {
    if (session.current && session.current.owner !== owner) {
      session.current = undefined
      setState(EMPTY_CHAT_STATE)
    }
    restored.current = false
  }, [owner])

  // An operator's replies arrive outside the user's turn, so they are polled for (#573).
  useEffect(() => {
    const current = session.current
    if (state.status !== 'waiting_operator' || !current) return
    return watchOperatorReplies({
      load: () => client.load(current.id, current.token),
      // A send that started meanwhile owns the state; the next tick catches up after it.
      onState: (next) =>
        setState((previous) => (previous.status === 'waiting_operator' ? next : previous)),
      isHidden: () => document.hidden,
    })
  }, [client, state.status])

  const forget = useCallback(() => {
    session.current = undefined
    clearSupportSession(audience)
  }, [audience])

  const restore = useCallback(async () => {
    if (restored.current || session.current) return
    restored.current = true
    const saved = readSupportSession(audience, owner)
    if (!saved) return
    session.current = saved
    try {
      const view = await client.load(saved.id, saved.token)
      // The account changed while the conversation was loading: it is no longer ours to show.
      if (session.current === saved) setState(chatStateFromView(view))
    } catch {
      // Deleted after 90 days, or the account changed: the next message starts a new one.
      if (session.current === saved) forget()
    }
  }, [audience, client, forget, owner])

  const send = useCallback(
    async (text: string) => {
      setState((current) => startSupportTurn(current, text))
      try {
        if (!session.current) {
          const started = await client.start(audience, locale)
          const { id } = started.conversation
          session.current = started.token ? { id, token: started.token, owner } : { id, owner }
          saveSupportSession(audience, session.current)
        }
        const { id, token } = session.current
        for await (const event of client.send(id, text, token)) {
          setState((current) => applySupportEvent(current, event))
        }
      } catch (error: unknown) {
        const status = error instanceof SupportClientError ? error.status : undefined
        if (status === 404) forget()
        setState((current) => failSupportTurn(current, status, navigator.onLine))
      }
    },
    [audience, client, forget, locale, owner],
  )

  return { ...state, send, restore }
}
