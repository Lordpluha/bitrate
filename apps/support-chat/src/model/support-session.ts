import type { SupportChatContract } from '@bitrate/support-core/client'

type Audience = SupportChatContract['props']['audience']

/** A support conversation, kept for this browser session: a reload finds it, closing the tab ends it. */
export interface SupportSession {
  id: string
  /** Guest access token; absent when the conversation belongs to the signed-in account. */
  token?: string
  /** Account id, or `guest`: a session is never reopened for anyone else on this browser. */
  owner: string
}

/** The names the apps used before the chat moved here, so a deployment keeps open conversations. */
const key = (audience: Audience) => `bitrate:support:${audience}`

/**
 * The session saved by the same owner; `undefined` when there is none, it belongs to someone else
 * (a shared device after sign-out), storage is blocked or the value is corrupt.
 */
export function readSupportSession(audience: Audience, owner: string): SupportSession | undefined {
  try {
    const value: unknown = JSON.parse(sessionStorage.getItem(key(audience)) ?? 'null')
    if (typeof value !== 'object' || value === null) return undefined
    if (!('id' in value) || typeof value.id !== 'string') return undefined
    if (!('owner' in value) || value.owner !== owner) return undefined
    const token = 'token' in value && typeof value.token === 'string' ? value.token : undefined
    return token ? { id: value.id, token, owner } : { id: value.id, owner }
  } catch {
    return undefined
  }
}

/** Saves the session; without storage it lasts until the page closes. */
export function saveSupportSession(audience: Audience, session: SupportSession): void {
  try {
    sessionStorage.setItem(key(audience), JSON.stringify(session))
  } catch {
    // Storage blocked: nothing else depends on it.
  }
}

/** Forgets the session, so the next message starts a new conversation. */
export function clearSupportSession(audience: Audience): void {
  try {
    sessionStorage.removeItem(key(audience))
  } catch {
    // Storage blocked: there is nothing to clear.
  }
}
