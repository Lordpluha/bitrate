import { describe, expect, it } from 'vitest'
import {
  trackAudioFile as audioFile,
  track as sharedTrack,
  trackDetail as sharedTrackDetail,
} from '@testing/track'
import {
  canListen,
  canReprocess,
  canRestoreTrack,
  canTakeDownTrack,
  isTrackStuck,
  listenableRenditions,
  STUCK_AFTER_MS,
  type Track,
  type TrackDetail,
  trackNeedsAttention,
} from './track'

const NOW = new Date('2026-09-14T12:00:00.000Z')

/** A track mid-transcode, started at NOW, that has not finished an attempt yet. */
const track = (overrides: Partial<Track> = {}): Track =>
  sharedTrack({
    processingStatus: 'PROCESSING',
    processingAttempts: 0,
    processingStartedAt: NOW,
    updatedAt: NOW,
    createdAt: NOW,
    ...overrides,
  })

/** The shared detail, but over this spec's NOW-dated track. */
const trackDetail = (overrides: Partial<TrackDetail> = {}): TrackDetail =>
  sharedTrackDetail({ ...track({ processingStatus: 'READY' }), ...overrides })

describe('isTrackStuck', () => {
  it('is false while the track is inside the window', () => {
    const started = new Date(NOW.getTime() - STUCK_AFTER_MS + 1000)

    expect(isTrackStuck({ track: track({ processingStartedAt: started }), now: NOW })).toBe(false)
  })

  it('is true once the track is past it', () => {
    const started = new Date(NOW.getTime() - STUCK_AFTER_MS - 1000)

    expect(isTrackStuck({ track: track({ processingStartedAt: started }), now: NOW })).toBe(true)
  })

  it('falls back to updatedAt for a track that never recorded a start, and is stuck once that is old', () => {
    const staleUpdate = new Date(NOW.getTime() - STUCK_AFTER_MS - 1000)
    const never = track({ processingStartedAt: null, updatedAt: staleUpdate })

    expect(isTrackStuck({ track: never, now: NOW })).toBe(true)
  })

  it('is false for a track with no start but a recent updatedAt', () => {
    const recentUpdate = new Date(NOW.getTime() - STUCK_AFTER_MS + 1000)
    const never = track({ processingStartedAt: null, updatedAt: recentUpdate })

    expect(isTrackStuck({ track: never, now: NOW })).toBe(false)
  })

  it('is false for a finished track, even one that took hours', () => {
    const slow = track({
      processingStatus: 'READY',
      processingStartedAt: new Date(NOW.getTime() - STUCK_AFTER_MS * 10),
    })

    expect(isTrackStuck({ track: slow, now: NOW })).toBe(false)
  })
})

describe('trackNeedsAttention', () => {
  it('flags a failed track regardless of timing', () => {
    const failed = track({ processingStatus: 'FAILED', processingStartedAt: NOW })

    expect(trackNeedsAttention({ track: failed, now: NOW })).toBe(true)
  })

  it('leaves a healthy in-flight track alone', () => {
    expect(trackNeedsAttention({ track: track(), now: NOW })).toBe(false)
  })
})

describe('canReprocess', () => {
  it('refuses a track that already finished', () => {
    expect(canReprocess(track({ processingStatus: 'READY' }))).toBe(false)
  })

  it('allows a failed or in-flight track', () => {
    expect(canReprocess(track({ processingStatus: 'FAILED' }))).toBe(true)
    expect(canReprocess(track({ processingStatus: 'PROCESSING' }))).toBe(true)
  })

  it('refuses a taken-down track even while still marked FAILED', () => {
    const takenDown = track({ processingStatus: 'FAILED', takenDownAt: NOW })

    expect(canReprocess(takenDown)).toBe(false)
  })
})

describe('canTakeDownTrack', () => {
  it('allows taking down a track that is not taken down', () => {
    expect(canTakeDownTrack(track()).allowed).toBe(true)
  })

  it('refuses a track that is already taken down', () => {
    const decision = canTakeDownTrack(track({ takenDownAt: NOW }))

    expect(decision).toEqual({
      allowed: false,
      reason: expect.stringContaining('already taken down'),
    })
  })
})

describe('canRestoreTrack', () => {
  it('allows restoring a taken-down track', () => {
    expect(canRestoreTrack(track({ takenDownAt: NOW })).allowed).toBe(true)
  })

  it('refuses a track that is not taken down', () => {
    const decision = canRestoreTrack(track())

    expect(decision).toEqual({ allowed: false, reason: expect.stringContaining('not taken down') })
  })
})

describe('canListen', () => {
  it('allows a READY track with a CMAF rendition', () => {
    expect(canListen(trackDetail())).toEqual({ allowed: true })
  })

  it('still allows a taken-down track, so an operator can review what was reported', () => {
    expect(canListen(trackDetail({ takenDownAt: NOW })).allowed).toBe(true)
  })

  it.each(['PROCESSING', 'FAILED'] as const)('refuses a %s track with a reason', (status) => {
    const decision = canListen(trackDetail({ processingStatus: status }))

    expect(decision).toEqual({
      allowed: false,
      reason: expect.stringContaining('has not finished processing'),
    })
  })

  it('refuses a READY track whose only renditions are Opus and HLS', () => {
    const decision = canListen(
      trackDetail({
        audioFiles: [audioFile({ format: 'opus', bitrate: 320 }), audioFile({ format: 'hls' })],
      }),
    )

    expect(decision).toEqual({
      allowed: false,
      reason: expect.stringContaining('has no playable rendition'),
    })
  })

  it('refuses a READY track with no renditions at all', () => {
    expect(canListen(trackDetail({ audioFiles: [] })).allowed).toBe(false)
  })
})

describe('listenableRenditions', () => {
  it('keeps only CMAF renditions, highest bitrate first', () => {
    const detail = trackDetail({
      audioFiles: [
        audioFile({ bitrate: 128 }),
        audioFile({ bitrate: 320 }),
        audioFile({ format: 'opus', bitrate: 320 }),
        audioFile({ bitrate: 192 }),
      ],
    })

    const renditions = listenableRenditions(detail)

    expect(renditions.map((file) => file.bitrate)).toEqual([320, 192, 128])
    expect(renditions.every((file) => file.format === 'cmaf')).toBe(true)
  })

  it('is empty when the track has no CMAF rendition', () => {
    const detail = trackDetail({ audioFiles: [audioFile({ format: 'opus', bitrate: 320 })] })

    expect(listenableRenditions(detail)).toEqual([])
  })
})
