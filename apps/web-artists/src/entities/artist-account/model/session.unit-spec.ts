import { createI18n } from '@shared/i18n'
import { describe, expect, it } from 'vitest'
import { artistSessionSchema, describeSessionDevice } from './session'

const en = createI18n({ locale: 'en' }).t

const session = {
  id: '6f1c2b8e-3a4d-4e5f-8a9b-0c1d2e3f4a5b',
  userAgent: 'Mozilla/5.0',
  createdAt: '2026-10-01T10:00:00+02:00',
  lastUsedAt: null,
  expiresAt: '2026-11-01T10:00:00Z',
  current: true,
}

describe('artistSessionSchema', () => {
  it('keeps every field of a session with offset timestamps', () => {
    expect(artistSessionSchema.parse(session)).toEqual(session)
  })

  it('rejects a session without its timestamps', () => {
    expect(
      artistSessionSchema.safeParse({ ...session, createdAt: undefined })
        .success,
    ).toBe(false)
  })
})

const agents = {
  edge: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Safari/537.36 Edg/120.0',
  opera:
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Safari/537.36 OPR/106.0',
  firefox:
    'Mozilla/5.0 (X11; Linux x86_64; rv:121.0) Gecko/20100101 Firefox/121.0',
  chromeAndroid:
    'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Mobile Safari/537.36',
  safariIphone:
    'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1',
  safariMac:
    'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Safari/605.1.15',
  chromeOs:
    'Mozilla/5.0 (X11; CrOS x86_64 14541.0.0) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Safari/537.36',
}

describe('describeSessionDevice', () => {
  it('names browser and system, preferring the specific browser over its engine', () => {
    expect(describeSessionDevice(agents.edge, en)).toBe('Edge on Windows')
    expect(describeSessionDevice(agents.opera, en)).toBe('Opera on Windows')
    expect(describeSessionDevice(agents.firefox, en)).toBe('Firefox on Linux')
    expect(describeSessionDevice(agents.chromeAndroid, en)).toBe(
      'Chrome on Android',
    )
    expect(describeSessionDevice(agents.safariIphone, en)).toBe('Safari on iOS')
    expect(describeSessionDevice(agents.safariMac, en)).toBe('Safari on macOS')
    expect(describeSessionDevice(agents.chromeOs, en)).toBe(
      'Chrome on ChromeOS',
    )
  })

  it('names only the browser or only the system when the other is unknown', () => {
    expect(describeSessionDevice('Firefox/121.0', en)).toBe('Firefox')
    expect(describeSessionDevice('Safari/605.1', en)).toBe('Safari')
    expect(describeSessionDevice('curl (Windows NT)', en)).toBe('Windows')
    expect(describeSessionDevice('bot (Linux)', en)).toBe('Linux')
  })

  it('falls back to plain wording for an unrecognised or missing agent', () => {
    expect(describeSessionDevice('curl/8.0', en)).toBe('Unknown browser')
    expect(describeSessionDevice(null, en)).toBe('Unknown device')
    expect(describeSessionDevice('', en)).toBe('Unknown device')
  })
})
