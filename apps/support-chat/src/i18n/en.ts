import type { ChatMessages } from './chat-messages'

export const en: ChatMessages = {
  open: 'Open support chat',
  close: 'Close support chat',
  title: 'Bitrate support',
  placeholder: 'Ask a question',
  send: 'Send',
  emptyTitle: 'How can we help?',
  sources: 'Sources',
  operator: 'Bitrate team',
  emptyDescription: {
    listener:
      'Ask about your account, sign-in, playback or privacy. The assistant answers from our help articles, and a person can take over.',
    artist:
      'Ask about releases, rights, review or your account. The assistant answers from our help articles, and a person can take over.',
  },
  status: {
    waiting_operator: 'An operator will reply here as soon as possible.',
    error: 'Something went wrong. Try again.',
    limited: 'Too many messages. Wait a moment and try again.',
    offline: 'You are offline. Check your connection.',
    unavailable: 'The chat is temporarily unavailable. Try again later.',
  },
}
