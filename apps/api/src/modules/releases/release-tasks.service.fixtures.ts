import { prismaMock, resetPrismaMock } from '@test/mocks'
import { ReleaseTasksService } from './release-tasks.service'

export const OWNER = '019a0000-0000-7000-8000-000000000001'
export const RELEASE = '019a0000-0000-7000-8000-000000000002'
export const TASK = '019a0000-0000-7000-8000-000000000003'
export const CONTRIBUTOR = '019a0000-0000-7000-8000-000000000004'
export const NOW = new Date('2026-11-10T12:00:00.000Z')
export const VERSION = '2026-11-09T10:00:00.000Z'
export const TASK_ROW = { id: TASK, releaseId: RELEASE, title: 'Pitch playlists' }

/** The order a release checklist and the artist task list must use. */
export const EXPECTED_ORDER = [
  { status: 'asc' as const },
  { dueAt: { sort: 'asc' as const, nulls: 'last' as const } },
  { createdAt: 'asc' as const },
  { id: 'asc' as const },
]

/** The release ownership lookup every task operation starts with. */
export const OWNED_RELEASE_QUERY = {
  where: { id: RELEASE, ownerArtistId: OWNER, deletedAt: null },
  select: { id: true },
}

/** A tasks service over the shared Prisma mock with an owned release and a credited assignee. */
export function createReleaseTasksHarness() {
  resetPrismaMock()
  prismaMock.release.findFirst.mockResolvedValue({ id: RELEASE } as never)
  prismaMock.releaseContributor.findFirst.mockResolvedValue({ id: CONTRIBUTOR } as never)
  prismaMock.releaseTask.updateManyAndReturn.mockResolvedValue([TASK_ROW] as never)
  prismaMock.releaseTask.deleteMany.mockResolvedValue({ count: 1 })
  return { prisma: prismaMock, service: new ReleaseTasksService(prismaMock) }
}
