/** Wire payloads shaped like the API's support inbox answers, shared by the support specs. */
export const MESSAGE_RESPONSE = {
  id: '7c9e6679-7425-40de-944b-e07fc1f90ae7',
  role: 'assistant',
  text: 'Try signing out and back in.',
  citations: [
    { chunkId: 'kb-1', title: 'Signing in', url: 'https://bitrate.me/help/sign-in' },
    { chunkId: 'kb-2', title: 'Sessions' },
  ],
  createdAt: '2026-09-01T10:05:00.000Z',
}

export const ITEM_RESPONSE = {
  id: '3f2504e0-4f89-41d3-9a0c-0305e82c3301',
  audience: 'artist',
  channel: 'telegram',
  locale: 'uk',
  state: 'waiting_operator',
  userId: null,
  ticket: {
    reason: 'Cannot sign in',
    status: 'open',
    createdAt: '2026-09-01T10:00:00.000Z',
    resolvedAt: null,
  },
  lastMessage: MESSAGE_RESPONSE,
  lastMessageAt: '2026-09-01T10:05:00.000Z',
  createdAt: '2026-09-01T09:59:00.000Z',
}

export const CONVERSATION_RESPONSE = {
  ...ITEM_RESPONSE,
  messages: [MESSAGE_RESPONSE],
  handoffQuestionIds: [MESSAGE_RESPONSE.id],
}
