import type { PrismaService } from '@infra/prisma/prisma.service'
import { jest } from '@jest/globals'
import {
  AlbumType,
  type Prisma,
  ReleaseMasterOwner,
  ReleaseRightType,
  ReleaseStatus,
} from '@prisma/client'
import { ArtistDashboardService } from './artist-dashboard.service'
import type { CURRENT_RELEASE_SELECT, ReadinessRecord } from './orm'

export const OWNER = 'artist-1'

/** The arguments a dashboard query passes to Prisma, read loosely to route a fake answer. */
export type QueryArgs = { where?: Record<string, unknown> } & Record<string, unknown>
type QueryFn = (args: QueryArgs) => Promise<unknown>
type QueryMock = jest.Mock<QueryFn>

/** The Prisma delegates the dashboard reads. */
export interface DashboardPrisma {
  release: { groupBy: QueryMock; findMany: QueryMock; findFirst: QueryMock }
  artistTrackDraft: { count: QueryMock }
  releaseTask: { count: QueryMock; findMany: QueryMock }
}

export type DraftRow = ReadinessRecord & { id: string; title: string }
export type CurrentRecord = Prisma.ReleaseGetPayload<{ select: typeof CURRENT_RELEASE_SELECT }>
type LeadDraft = CurrentRecord['trackDrafts'][number]

export interface UpcomingRow {
  id: string
  title: string
  status: ReleaseStatus
  cover: string | null
  scheduledAt: Date | null
}

export interface NextTaskRow {
  id: string
  title: string
  status: string
  dueAt: Date | null
  release: { id: string; title: string }
}

/** The saved data each dashboard query answers with. */
export interface DashboardData {
  byStatus: { status: ReleaseStatus; _count: { _all: number } }[]
  tracks: number
  activeCurrent: CurrentRecord | null
  latestCurrent: CurrentRecord | null
  drafts: DraftRow[]
  rejected: { id: string; title: string }[]
  upcoming: UpcomingRow[]
  taskOpen: number
  taskOverdue: number
  nextTasks: NextTaskRow[]
  /** What the separate blocker lookup for the current release finds. */
  blockerRecord: ReadinessRecord | null
}

const EMPTY: DashboardData = {
  byStatus: [],
  tracks: 0,
  activeCurrent: null,
  latestCurrent: null,
  drafts: [],
  rejected: [],
  upcoming: [],
  taskOpen: 0,
  taskOverdue: 0,
  nextTasks: [],
  blockerRecord: null,
}

/** A release that passes every submission rule. */
export const readyRecord = (): ReadinessRecord => ({
  status: ReleaseStatus.DRAFT,
  updatedAt: new Date('2026-01-01T00:00:00Z'),
  upc: '123456789012',
  cover: 'covers/ready.jpg',
  masterOwnerType: ReleaseMasterOwner.ARTIST,
  trackDrafts: [
    {
      id: 'draft-track-1',
      isrc: 'USRC17607839',
      audioKey: 'audio/1.flac',
      sourceTrackId: null,
      sourceTrack: null,
      _count: { genres: 1 },
    },
  ],
  tracks: [],
  contributors: [],
  splits: [{ rightType: ReleaseRightType.RECORDING, shareBasisPoints: 10_000 }],
})

/** A release missing its cover and master owner: exactly two blockers. */
export const blockedRecord = (): ReadinessRecord => ({
  ...readyRecord(),
  cover: null,
  masterOwnerType: null,
})

export const draftRow = (id: string, record: ReadinessRecord): DraftRow => ({
  ...record,
  id,
  title: `Title ${id}`,
})

export const leadDraft = (overrides: Partial<LeadDraft> = {}): LeadDraft => ({
  id: 'lead-1',
  title: 'Draft title',
  duration: 120,
  waveform: [0.1, 0.5],
  sourceTrack: null,
  ...overrides,
})

export const currentRecord = (
  overrides: Partial<CurrentRecord> = {},
  trackDrafts: LeadDraft[] = [leadDraft()],
): CurrentRecord => ({
  id: 'current-1',
  title: 'Current',
  type: AlbumType.SINGLE,
  status: ReleaseStatus.DRAFT,
  cover: null,
  scheduledAt: null,
  updatedAt: new Date('2026-02-01T00:00:00Z'),
  trackDrafts,
  ...overrides,
})

type Where = Record<string, unknown>

function releaseList(d: DashboardData, where: Where) {
  if (where.status === ReleaseStatus.DRAFT) return d.drafts
  if (where.status === ReleaseStatus.REJECTED) return d.rejected
  if (where.scheduledAt) return d.upcoming
  return []
}

function releaseOne(d: DashboardData, where: Where) {
  if (where.id) return d.blockerRecord
  if (where.status) return d.activeCurrent
  return d.latestCurrent
}

/** Routes each query to its answer by what it asks for, as the database would. */
export function makeDashboard(data: Partial<DashboardData> = {}) {
  const d: DashboardData = { ...EMPTY, ...data }
  const prisma: DashboardPrisma = {
    release: {
      groupBy: jest.fn<QueryFn>(async () => d.byStatus),
      findMany: jest.fn<QueryFn>(({ where = {} }: QueryArgs) =>
        Promise.resolve(releaseList(d, where)),
      ),
      findFirst: jest.fn<QueryFn>(({ where = {} }: QueryArgs) =>
        Promise.resolve(releaseOne(d, where)),
      ),
    },
    artistTrackDraft: { count: jest.fn<QueryFn>(async () => d.tracks) },
    releaseTask: {
      count: jest.fn<QueryFn>(async ({ where = {} }: QueryArgs) =>
        where.dueAt ? d.taskOverdue : d.taskOpen,
      ),
      findMany: jest.fn<QueryFn>(async () => d.nextTasks),
    },
  }
  const service = new ArtistDashboardService(prisma as unknown as PrismaService)
  return { prisma, service }
}
