import { createI18n } from '@shared/i18n'
import { describe, expect, it } from 'vitest'
import { describeBlocker } from './rights'

const { t } = createI18n({ locale: 'en' })
const TRACK_ID = '019a0000-0000-7000-8000-000000000301'

describe('describeBlocker', () => {
  it('describes release-level blockers with their own messages', () => {
    const names = { contributors: {} }
    expect(describeBlocker({ code: 'COVER_MISSING' }, names, t)).toBe(
      t('release.blocker.coverMissing'),
    )
    expect(describeBlocker({ code: 'MASTER_OWNER_MISSING' }, names, t)).toBe(
      t('release.blocker.masterOwner'),
    )
    expect(describeBlocker({ code: 'WRITERS_NOT_CONFIRMED' }, names, t)).toBe(
      t('release.blocker.writers'),
    )
  })

  it('names the recording that still needs audio', () => {
    expect(
      describeBlocker(
        { code: 'TRACK_AUDIO_MISSING', trackId: TRACK_ID },
        { contributors: {}, tracks: { [TRACK_ID]: 'Night drive' } },
        t,
      ),
    ).toBe('Upload audio for Night drive')
  })

  it('falls back to a generic recording when the track name is unknown', () => {
    const blocker = { code: 'TRACK_AUDIO_MISSING', trackId: TRACK_ID } as const
    expect(describeBlocker(blocker, { contributors: {} }, t)).toBe(
      'Upload audio for a recording',
    )
    expect(describeBlocker(blocker, { contributors: {}, tracks: {} }, t)).toBe(
      'Upload audio for a recording',
    )
  })
})
