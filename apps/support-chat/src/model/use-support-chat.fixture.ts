import type {
  ClientSupportEvent,
  SupportClient,
  SupportConversationView,
} from '@bitrate/support-core/client'
import { vi } from 'vitest'
import type { UseSupportChatInput } from './use-support-chat'

/** Storage key of `support-session.ts`: the specs read what the hook saved. */
const SESSION_KEY = 'bitrate:support:listener'

export const GUEST: UseSupportChatInput = {
  apiBaseUrl: 'https://api.test',
  audience: 'listener',
  locale: 'en',
  owner: 'guest',
}

/** A support client whose requests the spec answers. */
export const fakeSupportClient = () => ({
  start: vi.fn<SupportClient['start']>(),
  load: vi.fn<SupportClient['load']>(),
  send: vi.fn<SupportClient['send']>(),
})

export type FakeSupportClient = ReturnType<typeof fakeSupportClient>

/** A reply stream that yields `events` in order. */
export async function* streamOf(events: ClientSupportEvent[]): AsyncGenerator<ClientSupportEvent> {
  for (const event of events) yield event
}

/** A reply stream that fails before its first event. */
export async function* failingStream(error: Error): AsyncGenerator<ClientSupportEvent> {
  yield* []
  throw error
}

/** A loaded conversation with one operator message. */
export const conversationView = (
  id: string,
  state: SupportConversationView['state'] = 'bot',
): SupportConversationView => ({
  id,
  state,
  messages: [{ id: `${id}-m1`, role: 'operator', text: 'Hi', citations: [] }],
})

/** The session the hook saved, or `null`. */
export const savedSession = (): unknown => JSON.parse(sessionStorage.getItem(SESSION_KEY) ?? 'null')

export const saveSession = (value: unknown): void => {
  sessionStorage.setItem(SESSION_KEY, JSON.stringify(value))
}
