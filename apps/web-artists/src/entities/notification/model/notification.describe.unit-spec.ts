import { createI18n } from '@shared/i18n'
import { describe, expect, it } from 'vitest'
import {
  type ArtistNotification,
  describeNotification,
  notificationTime,
} from './notification.schema'

const i18n = createI18n({ locale: 'en' })

const notice = (
  overrides: Partial<ArtistNotification>,
): ArtistNotification => ({
  id: 'n1',
  kind: 'RELEASE_APPROVED',
  actionRequired: false,
  releaseId: '0b0e6c1a-3c1f-4f7e-9b4a-2d6f2b6b9c10',
  releaseTitle: 'Night Drive',
  at: '2026-12-01T10:00:00+02:00',
  unread: true,
  ...overrides,
})

describe('describeNotification', () => {
  it.each([
    ['CHANGES_REQUESTED', 'The reviewer requested changes'],
    ['RELEASE_SUBMITTED', 'Submitted for Bitrate review'],
    ['RELEASE_APPROVED', 'Approved by Bitrate review'],
    ['RELEASE_RELEASED', 'Live on Bitrate'],
    ['PUBLISH_FAILED', 'Publishing failed — Bitrate has been notified'],
  ] as const)('describes %s', (kind, text) => {
    expect(describeNotification(notice({ kind }), i18n)).toBe(text)
  })

  it('names the store a delivery is about', () => {
    expect(
      describeNotification(
        notice({ kind: 'DELIVERY_FAILED', destination: 'SPOTIFY' }),
        i18n,
      ),
    ).toBe('Delivery to Spotify failed')
    expect(
      describeNotification(
        notice({ kind: 'DELIVERY_LIVE', destination: 'TIDAL' }),
        i18n,
      ),
    ).toBe('Live on TIDAL')
  })

  it('falls back to a generic store without a destination', () => {
    expect(
      describeNotification(notice({ kind: 'DELIVERY_FAILED' }), i18n),
    ).toBe('Delivery to a store failed')
    expect(describeNotification(notice({ kind: 'DELIVERY_LIVE' }), i18n)).toBe(
      'Live on a store',
    )
  })

  it('counts decided changes, treating missing counts as zero', () => {
    expect(
      describeNotification(
        notice({
          kind: 'RELEASE_CHANGES_DECIDED',
          approvedCount: 3,
          rejectedCount: 1,
        }),
        i18n,
      ),
    ).toBe('Changes reviewed: 3 approved, 1 rejected')
    expect(
      describeNotification(notice({ kind: 'RELEASE_CHANGES_DECIDED' }), i18n),
    ).toBe('Changes reviewed: 0 approved, 0 rejected')
  })
})

describe('notificationTime', () => {
  const now = Date.parse('2026-12-10T12:00:00Z')
  const ago = (ms: number) => new Date(now - ms).toISOString()

  it('says just now under a minute', () => {
    expect(notificationTime(ago(59_000), i18n, now)).toBe('just now')
  })

  it('switches to minutes at exactly one minute', () => {
    expect(notificationTime(ago(60_000), i18n, now)).toBe('1 minute ago')
  })

  it('picks the largest whole unit', () => {
    expect(notificationTime(ago(2 * 3_600_000), i18n, now)).toBe('2 hours ago')
    expect(notificationTime(ago(3 * 86_400_000), i18n, now)).toBe('3 days ago')
  })

  it('uses natural words for adjacent days', () => {
    expect(notificationTime(ago(86_400_000), i18n, now)).toBe('yesterday')
  })
})
