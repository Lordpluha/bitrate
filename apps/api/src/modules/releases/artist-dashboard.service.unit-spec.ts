import { describe, expect, it } from '@jest/globals'
import { ReleaseStatus, ReleaseTaskStatus } from '@prisma/client'
import {
  blockedRecord,
  currentRecord,
  draftRow,
  leadDraft,
  makeDashboard,
  OWNER,
  readyRecord,
} from './artist-dashboard.service.fixtures'

const group = (status: ReleaseStatus, all: number) => ({ status, _count: { _all: all } })
const PUBLISHED_SOURCE = {
  publishedAt: new Date('2020-01-01T00:00:00Z'),
  deletedAt: null,
  moderationBlockedAt: null,
  processingStatus: 'READY' as const,
}

describe('ArtistDashboardService.summary', () => {
  it('sums every status and reports drafts, in review and released separately', async () => {
    const { service } = makeDashboard({
      byStatus: [
        group(ReleaseStatus.DRAFT, 3),
        group(ReleaseStatus.SUBMITTED, 2),
        group(ReleaseStatus.RELEASED, 4),
        group(ReleaseStatus.REJECTED, 1),
      ],
      tracks: 7,
    })
    const { counts } = await service.summary(OWNER)
    expect(counts).toEqual({ releases: 10, drafts: 3, inReview: 2, released: 4, tracks: 7 })
  })

  it('reports zero for statuses the artist has no releases in', async () => {
    const { service } = makeDashboard({ byStatus: [group(ReleaseStatus.RELEASED, 2)] })
    const { counts } = await service.summary(OWNER)
    expect(counts).toEqual({ releases: 2, drafts: 0, inReview: 0, released: 2, tracks: 0 })
  })

  it('lists requested changes, blocked drafts and overdue tasks as attention', async () => {
    const { service } = makeDashboard({
      rejected: [{ id: 'rej-1', title: 'Rejected one' }],
      drafts: [draftRow('blocked', blockedRecord()), draftRow('ready', readyRecord())],
      taskOverdue: 2,
    })
    const { attention } = await service.summary(OWNER)
    expect(attention).toEqual([
      { kind: 'CHANGES_REQUESTED', releaseId: 'rej-1', releaseTitle: 'Rejected one' },
      { kind: 'BLOCKERS', releaseId: 'blocked', releaseTitle: 'Title blocked', count: 2 },
      { kind: 'OVERDUE_TASKS', count: 2 },
    ])
  })

  it('needs no attention when drafts are ready and nothing is overdue', async () => {
    const { service } = makeDashboard({ drafts: [draftRow('ready', readyRecord())] })
    const { attention } = await service.summary(OWNER)
    expect(attention).toEqual([])
  })

  it('shows only scheduled releases as upcoming and passes tasks through', async () => {
    const scheduledAt = new Date('2026-07-01T00:00:00Z')
    const next = [
      {
        id: 'task-1',
        title: 'Upload cover',
        status: ReleaseTaskStatus.TODO,
        dueAt: null,
        release: { id: 'r1', title: 'R1' },
      },
    ]
    const { service } = makeDashboard({
      upcoming: [
        { id: 'up-1', title: 'Soon', status: ReleaseStatus.SCHEDULED, cover: 'c.jpg', scheduledAt },
        { id: 'up-2', title: 'Unset', status: ReleaseStatus.DRAFT, cover: null, scheduledAt: null },
      ],
      taskOpen: 4,
      taskOverdue: 0,
      nextTasks: next,
    })
    const result = await service.summary(OWNER)
    expect(result.upcoming).toEqual([
      { id: 'up-1', title: 'Soon', status: ReleaseStatus.SCHEDULED, cover: 'c.jpg', scheduledAt },
    ])
    expect(result.tasks).toEqual({ open: 4, overdue: 0, next })
  })
})

describe('ArtistDashboardService.summary current release', () => {
  it('is null when the artist has no releases', async () => {
    const { service } = makeDashboard()
    await expect(service.summary(OWNER)).resolves.toMatchObject({ currentRelease: null })
  })

  it('falls back to the newest release and prefers the published source track', async () => {
    const lead = leadDraft({
      sourceTrack: { ...PUBLISHED_SOURCE, title: 'Published title', duration: 200 },
    })
    const { service } = makeDashboard({
      latestCurrent: currentRecord({ status: ReleaseStatus.RELEASED }, [lead]),
      blockerRecord: blockedRecord(),
    })
    const { currentRelease } = await service.summary(OWNER)
    expect(currentRelease).toEqual({
      id: 'current-1',
      title: 'Current',
      type: 'SINGLE',
      status: ReleaseStatus.RELEASED,
      cover: null,
      scheduledAt: null,
      updatedAt: new Date('2026-02-01T00:00:00Z'),
      leadTrack: { id: 'lead-1', title: 'Published title', duration: 200, waveform: [0.1, 0.5] },
      blockerCount: 0,
    })
  })

  it('uses the draft track’s own title and duration without a source track', async () => {
    const { service } = makeDashboard({
      activeCurrent: currentRecord({ status: ReleaseStatus.SUBMITTED }),
      blockerRecord: blockedRecord(),
    })
    const { currentRelease } = await service.summary(OWNER)
    expect(currentRelease?.leadTrack).toEqual({
      id: 'lead-1',
      title: 'Draft title',
      duration: 120,
      waveform: [0.1, 0.5],
    })
    expect(currentRelease?.blockerCount).toBe(0)
  })

  it('has no lead track when the release has no playable track', async () => {
    const { service } = makeDashboard({ activeCurrent: currentRecord({}, []) })
    const { currentRelease } = await service.summary(OWNER)
    expect(currentRelease?.leadTrack).toBeNull()
  })

  it('reuses the blocker count of a recent draft without another lookup', async () => {
    const { prisma, service } = makeDashboard({
      activeCurrent: currentRecord({ id: 'blocked' }),
      drafts: [draftRow('blocked', blockedRecord())],
    })
    const { currentRelease } = await service.summary(OWNER)
    expect(currentRelease?.blockerCount).toBe(2)
    expect(prisma.release.findFirst).toHaveBeenCalledTimes(1)
  })

  it('looks up blockers of an older current draft', async () => {
    const { service } = makeDashboard({
      activeCurrent: currentRecord({ id: 'old-draft' }),
      blockerRecord: blockedRecord(),
    })
    const { currentRelease } = await service.summary(OWNER)
    expect(currentRelease?.blockerCount).toBe(2)
  })

  it('counts no blockers when the older draft is no longer found', async () => {
    const { service } = makeDashboard({ activeCurrent: currentRecord({ id: 'gone' }) })
    const { currentRelease } = await service.summary(OWNER)
    expect(currentRelease?.blockerCount).toBe(0)
  })
})
