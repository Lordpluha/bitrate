'use client'

import { refreshToken } from '@/shared/api/client/fetchClient'

/** Handlers for the named events of one stream; each receives the event's parsed JSON. */
export type ServerEventHandlers = Record<string, (data: unknown) => void>

/** Input for {@link subscribeServerEvents}. */
export interface SubscribeServerEventsInput {
  /** API path of the stream, such as `/api/v1/me/notifications/stream`. */
  path: string
  handlers: ServerEventHandlers
}

const apiBaseUrl = process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, '')
/** First wait before reopening a refused stream; doubles up to the maximum. */
const RETRY_MIN_MS = 5_000
const RETRY_MAX_MS = 60_000

const parseData = (event: MessageEvent<unknown>): unknown => {
  if (typeof event.data !== 'string') return undefined
  try {
    return JSON.parse(event.data)
  } catch {
    return undefined
  }
}

/**
 * Follows a Server-Sent Events endpoint of the API with the session cookie until the returned
 * function runs. The browser reconnects a dropped stream by itself; a refused one (an expired
 * session answers 401) closes it for good, so the session is refreshed and the stream reopened
 * after a growing delay.
 */
export function subscribeServerEvents({
  path,
  handlers,
}: SubscribeServerEventsInput): () => void {
  if (typeof EventSource === 'undefined') return () => undefined
  let source: EventSource | undefined
  let timer: ReturnType<typeof setTimeout> | undefined
  let delay = RETRY_MIN_MS
  let stopped = false

  const reopen = async () => {
    await refreshToken()
    if (!stopped) open()
  }

  const open = () => {
    const next = new EventSource(`${apiBaseUrl ?? ''}${path}`, {
      withCredentials: true,
    })
    next.onopen = () => {
      delay = RETRY_MIN_MS
    }
    next.onerror = () => {
      if (stopped || next.readyState !== EventSource.CLOSED) return
      timer = setTimeout(() => void reopen(), delay)
      delay = Math.min(delay * 2, RETRY_MAX_MS)
    }
    for (const [name, handle] of Object.entries(handlers)) {
      next.addEventListener(name, (event: MessageEvent<unknown>) => {
        const data = parseData(event)
        if (data !== undefined) handle(data)
      })
    }
    source = next
  }

  open()
  return () => {
    stopped = true
    clearTimeout(timer)
    source?.close()
  }
}
