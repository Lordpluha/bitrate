import { describe, expect, it } from 'vitest'
import { isTrackStuck, STUCK_AFTER_MS, type Track } from './track'

const NOW = new Date('2026-09-14T12:00:00.000Z')

function processingTrack(processingStartedAt: Date): Track {
  return {
    id: '3f2504e0-4f89-41d3-9a0c-0305e82c3301',
    title: 'Night Drive',
    artistUsername: 'dj-test',
    coverUrl: null,
    processingStatus: 'PROCESSING',
    processingError: null,
    processingAttempts: 0,
    processingStartedAt,
    processingFinishedAt: null,
    updatedAt: NOW,
    takenDownAt: null,
    createdAt: NOW,
  }
}

describe('isTrackStuck at the threshold', () => {
  it('is not stuck at exactly the threshold', () => {
    const started = new Date(NOW.getTime() - STUCK_AFTER_MS)

    expect(isTrackStuck({ track: processingTrack(started), now: NOW })).toBe(false)
  })

  it('is stuck one millisecond past it', () => {
    const started = new Date(NOW.getTime() - STUCK_AFTER_MS - 1)

    expect(isTrackStuck({ track: processingTrack(started), now: NOW })).toBe(true)
  })
})
