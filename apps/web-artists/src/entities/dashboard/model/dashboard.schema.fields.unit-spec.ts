import { describe, expect, it } from 'vitest'
import { artistDashboardSchema } from './dashboard.schema'

const releaseId = '019a0000-0000-7000-8000-000000000201'
const trackId = '019a0000-0000-7000-8000-000000000301'

const counts = { releases: 3, drafts: 1, inReview: 1, released: 1, tracks: 4 }

const leadTrack = (waveform: number[]) => ({
  id: trackId,
  title: 'Lead',
  duration: 180,
  waveform,
})

const currentRelease = (waveform: number[] = [0, 0.5, 1]) => ({
  id: releaseId,
  title: 'Night Drive',
  type: 'EP',
  status: 'SCHEDULED',
  cover: null,
  scheduledAt: '2026-11-06T21:03:00+02:00',
  updatedAt: '2026-11-01T10:00:00+02:00',
  blockerCount: 0,
  leadTrack: leadTrack(waveform),
})

const dashboard = (overrides: Record<string, unknown> = {}) => ({
  counts,
  currentRelease: currentRelease(),
  attention: [],
  upcoming: [],
  ...overrides,
})

describe('artistDashboardSchema fields', () => {
  it('keeps the release counts', () => {
    expect(artistDashboardSchema.parse(dashboard()).counts).toEqual(counts)
  })

  it('keeps the current release with its lead track and offset times', () => {
    const parsed = artistDashboardSchema.parse(dashboard())
    expect(parsed.currentRelease).toEqual(currentRelease())
  })

  it('accepts a short waveform of fractional peaks', () => {
    const parsed = artistDashboardSchema.parse(
      dashboard({ currentRelease: currentRelease([0.25, 0.5]) }),
    )
    expect(parsed.currentRelease?.leadTrack?.waveform).toEqual([0.25, 0.5])
  })

  it('rejects a waveform peak above one', () => {
    const result = artistDashboardSchema.safeParse(
      dashboard({ currentRelease: currentRelease([1.5]) }),
    )
    expect(result.success).toBe(false)
  })

  it('rejects a waveform longer than 400 peaks', () => {
    const result = artistDashboardSchema.safeParse(
      dashboard({ currentRelease: currentRelease(Array(401).fill(0.5)) }),
    )
    expect(result.success).toBe(false)
  })

  it('rejects an unknown release type', () => {
    const release = { ...currentRelease(), type: 'MIXTAPE' }
    const result = artistDashboardSchema.safeParse(
      dashboard({ currentRelease: release }),
    )
    expect(result.success).toBe(false)
  })
})

describe('artistDashboardSchema attention', () => {
  const blockers = {
    kind: 'BLOCKERS',
    releaseId,
    releaseTitle: 'Night Drive',
    count: 2,
  }
  const changes = { kind: 'CHANGES_REQUESTED', releaseId }

  it('keeps blocker and change-request items with their details', () => {
    const parsed = artistDashboardSchema.parse(
      dashboard({ attention: [blockers, changes] }),
    )
    expect(parsed.attention).toEqual([blockers, changes])
  })

  it('drops overdue task items the workspace no longer shows', () => {
    const parsed = artistDashboardSchema.parse(
      dashboard({
        attention: [{ kind: 'OVERDUE_TASKS', count: 3 }, blockers],
      }),
    )
    expect(parsed.attention).toEqual([blockers])
  })

  it('rejects an unknown attention kind', () => {
    const result = artistDashboardSchema.safeParse(
      dashboard({ attention: [{ kind: 'LATE' }] }),
    )
    expect(result.success).toBe(false)
  })

  it.each([
    ['null', null],
    ['a string', 'BLOCKERS'],
    ['an object without a kind', { count: 1 }],
  ])('rejects %s as an attention item without throwing', (_label, item) => {
    const result = artistDashboardSchema.safeParse(
      dashboard({ attention: [item] }),
    )
    expect(result.success).toBe(false)
  })

  it('rejects attention that is not a list', () => {
    const result = artistDashboardSchema.safeParse(
      dashboard({ attention: { kind: 'BLOCKERS' } }),
    )
    expect(result.success).toBe(false)
  })
})
