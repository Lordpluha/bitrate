import { describe, expect, it } from 'vitest'
import { chatLabels } from './chat-labels'

describe('chatLabels', () => {
  it('introduces the chat to listeners and artists differently', () => {
    expect(chatLabels('en', 'listener').emptyDescription).toContain('playback')
    expect(chatLabels('en', 'artist').emptyDescription).toContain('releases')
  })

  it.each([
    ['uk', 'Відкрити чат підтримки'],
    ['pl', 'Otwórz czat wsparcia'],
  ] as const)('speaks %s', (locale, open) => {
    expect(chatLabels(locale, 'listener').open).toBe(open)
  })

  it('falls back to English for a locale this build does not know', () => {
    expect(chatLabels('de' as never, 'listener').open).toBe('Open support chat')
  })
})
