import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals'
import { ReleaseStatus, ReleaseTaskStatus } from '@prisma/client'
import {
  blockedRecord,
  currentRecord,
  makeDashboard,
  OWNER,
} from './artist-dashboard.service.fixtures'
import { CURRENT_RELEASE_SELECT, releaseReadinessSelect } from './orm'

const NOW = new Date('2026-06-15T12:00:00Z')
const owned = { ownerArtistId: OWNER, deletedAt: null }
const openTasks = { release: owned, status: { not: ReleaseTaskStatus.DONE } }
const newestFirst = [{ updatedAt: 'desc' }, { id: 'desc' }]

describe('ArtistDashboardService.summary queries', () => {
  beforeEach(() => {
    jest.useFakeTimers({ doNotFake: ['nextTick', 'queueMicrotask'], now: NOW })
  })
  afterEach(() => {
    jest.useRealTimers()
  })

  it('counts only the artist’s live releases and unreleased tracks', async () => {
    const { prisma, service } = makeDashboard()
    await service.summary(OWNER)
    expect(prisma.release.groupBy).toHaveBeenCalledWith({
      by: ['status'],
      where: owned,
      _count: { _all: true },
    })
    expect(prisma.artistTrackDraft.count).toHaveBeenCalledWith({
      where: { ...owned, sourceTrackId: null },
    })
  })

  it('reads the newest drafts with readiness data and the newest rejected releases', async () => {
    const { prisma, service } = makeDashboard()
    await service.summary(OWNER)
    expect(prisma.release.findMany).toHaveBeenCalledWith({
      where: { ...owned, status: ReleaseStatus.DRAFT },
      orderBy: newestFirst,
      take: 10,
      select: { id: true, title: true, ...releaseReadinessSelect(OWNER) },
    })
    expect(prisma.release.findMany).toHaveBeenCalledWith({
      where: { ...owned, status: ReleaseStatus.REJECTED },
      orderBy: newestFirst,
      take: 10,
      select: { id: true, title: true },
    })
  })

  it('reads the next scheduled releases from now on', async () => {
    const { prisma, service } = makeDashboard()
    await service.summary(OWNER)
    expect(prisma.release.findMany).toHaveBeenCalledWith({
      where: { ...owned, scheduledAt: { gte: NOW } },
      orderBy: [{ scheduledAt: 'asc' }, { id: 'asc' }],
      take: 5,
      select: { id: true, title: true, status: true, cover: true, scheduledAt: true },
    })
  })

  it('counts open and overdue tasks and lists the next ones by due date', async () => {
    const { prisma, service } = makeDashboard()
    await service.summary(OWNER)
    expect(prisma.releaseTask.count).toHaveBeenCalledWith({ where: openTasks })
    expect(prisma.releaseTask.count).toHaveBeenCalledWith({
      where: { ...openTasks, dueAt: { lt: NOW } },
    })
    expect(prisma.releaseTask.findMany).toHaveBeenCalledWith({
      where: openTasks,
      orderBy: [{ dueAt: { sort: 'asc', nulls: 'last' } }, { createdAt: 'asc' }, { id: 'asc' }],
      take: 5,
      select: {
        id: true,
        title: true,
        status: true,
        dueAt: true,
        release: { select: { id: true, title: true } },
      },
    })
  })

  it('looks for an active release first, then falls back to the newest one', async () => {
    const { prisma, service } = makeDashboard()
    await service.summary(OWNER)
    expect(prisma.release.findFirst).toHaveBeenNthCalledWith(1, {
      where: {
        ...owned,
        status: { in: [ReleaseStatus.DRAFT, ReleaseStatus.SUBMITTED, ReleaseStatus.REJECTED] },
      },
      orderBy: newestFirst,
      select: CURRENT_RELEASE_SELECT,
    })
    expect(prisma.release.findFirst).toHaveBeenNthCalledWith(2, {
      where: owned,
      orderBy: newestFirst,
      select: CURRENT_RELEASE_SELECT,
    })
  })

  it('does not fall back when an active release exists', async () => {
    const { prisma, service } = makeDashboard({
      activeCurrent: currentRecord({ status: ReleaseStatus.SUBMITTED }),
    })
    await service.summary(OWNER)
    expect(prisma.release.findFirst).toHaveBeenCalledTimes(1)
  })

  it('checks blockers of a current draft outside the recent drafts by its id', async () => {
    const { prisma, service } = makeDashboard({
      activeCurrent: currentRecord({ id: 'old-draft' }),
      blockerRecord: blockedRecord(),
    })
    await service.summary(OWNER)
    expect(prisma.release.findFirst).toHaveBeenLastCalledWith({
      where: { id: 'old-draft', ownerArtistId: OWNER, deletedAt: null },
      select: releaseReadinessSelect(OWNER),
    })
  })
})
