import { act } from 'react'
import { createRoot } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { Friend } from '@/shared/api/schemas/social'
import { formatRelativeTime } from '@/shared/i18n/formatRelativeTime'
import type { Language } from '@/shared/i18n/languages'
import { useLanguageStore } from '@/shared/i18n/useLanguageStore'
import { usePresenceText } from './usePresenceText'

type PresenceText = ReturnType<typeof usePresenceText>

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })

const NOW = new Date('2026-12-01T12:00:00.000Z')
const FIVE_MINUTES_AGO = '2026-12-01T11:55:00.000Z'

const friend = (presence: Friend['presence']): Friend => ({
  friendsSince: '2026-01-01T00:00:00.000Z',
  user: { id: 'u1', username: 'maya', avatar: null },
  presence,
})

const nowPlaying = {
  id: 't1',
  title: 'Afterglow',
  cover: null,
  artist: { id: 'a1', username: 'Nova' },
}

let unmount: () => void = () => undefined

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(NOW)
})

afterEach(() => {
  unmount()
  vi.useRealTimers()
})

const Probe = ({ of, latest }: { of: Friend; latest: { current?: PresenceText } }) => {
  latest.current = usePresenceText(of)
  return null
}

/** The hook's result for a friend in the given interface language. */
const presenceText = (of: Friend, language: Language = 'en'): PresenceText => {
  useLanguageStore.setState({ language })
  const latest: { current?: PresenceText } = {}
  const root = createRoot(document.createElement('div'))
  act(() => root.render(<Probe of={of} latest={latest} />))
  unmount = () => act(() => root.unmount())
  if (!latest.current) throw new Error('usePresenceText did not render')
  return latest.current
}

describe('usePresenceText', () => {
  it('marks a now-playing line as listening, with the track and artist', () => {
    expect(presenceText(friend({ status: 'online', nowPlaying }))).toEqual({
      text: 'Listening to Afterglow · Nova',
      listening: true,
    })
  })

  it('says how long ago an away friend was active', () => {
    const time = formatRelativeTime(FIVE_MINUTES_AGO, NOW, 'en')
    expect(presenceText(friend({ status: 'away', lastActiveAt: FIVE_MINUTES_AGO }))).toEqual({
      text: `Away · ${time}`,
      listening: false,
    })
  })

  it('says when an offline friend was last seen', () => {
    const time = formatRelativeTime(FIVE_MINUTES_AGO, NOW, 'en')
    expect(presenceText(friend({ status: 'offline', lastActiveAt: FIVE_MINUTES_AGO }))).toEqual({
      text: `Last seen ${time}`,
      listening: false,
    })
  })

  it('formats the elapsed time in the interface language', () => {
    const { text } = presenceText(friend({ status: 'away', lastActiveAt: FIVE_MINUTES_AGO }), 'uk')
    expect(text).toContain(formatRelativeTime(FIVE_MINUTES_AGO, NOW, 'uk'))
    expect(text).not.toContain(formatRelativeTime(FIVE_MINUTES_AGO, NOW, 'en'))
  })

  it('shows a plain status line without a time', () => {
    expect(presenceText(friend({ status: 'online' }))).toEqual({
      text: 'Online',
      listening: false,
    })
    unmount()
    expect(presenceText(friend({ status: 'offline' }))).toEqual({
      text: 'Offline',
      listening: false,
    })
  })
})
