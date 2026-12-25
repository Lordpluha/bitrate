import { beforeEach, describe, expect, it } from '@jest/globals'
import { BadRequestException, ConflictException, NotFoundException } from '@nestjs/common'
import { RELEASE_ERRORS } from './errors'
import { TASK_SELECT } from './orm'
import {
  CONTRIBUTOR,
  createReleaseTasksHarness,
  EXPECTED_ORDER,
  OWNED_RELEASE_QUERY,
  OWNER,
  RELEASE,
  TASK,
  TASK_ROW,
  VERSION,
} from './release-tasks.service.fixtures'

let harness: ReturnType<typeof createReleaseTasksHarness>

beforeEach(() => {
  harness = createReleaseTasksHarness()
})

describe('ReleaseTasksService.list', () => {
  it('lists the release checklist in task order with its total', async () => {
    harness.prisma.releaseTask.findMany.mockResolvedValue([TASK_ROW] as never)
    harness.prisma.releaseTask.count.mockResolvedValue(1)
    await expect(harness.service.list(OWNER, RELEASE)).resolves.toEqual({
      data: [TASK_ROW],
      total: 1,
    })
    expect(harness.prisma.release.findFirst).toHaveBeenCalledWith(OWNED_RELEASE_QUERY)
    expect(harness.prisma.releaseTask.findMany).toHaveBeenCalledWith({
      where: { releaseId: RELEASE },
      select: TASK_SELECT,
      orderBy: EXPECTED_ORDER,
      take: 200,
    })
    expect(harness.prisma.releaseTask.count).toHaveBeenCalledWith({ where: { releaseId: RELEASE } })
  })

  it('rejects a release the artist does not own', async () => {
    harness.prisma.release.findFirst.mockResolvedValue(null)
    await expect(harness.service.list(OWNER, RELEASE)).rejects.toEqual(
      new NotFoundException(RELEASE_ERRORS.NOT_FOUND),
    )
    expect(harness.prisma.releaseTask.findMany).not.toHaveBeenCalled()
  })
})

describe('ReleaseTasksService.create', () => {
  it('stores a full task with its deadline and assignee', async () => {
    harness.prisma.releaseTask.create.mockResolvedValue(TASK_ROW as never)
    const input = {
      title: 'Pitch playlists',
      notes: 'Send by Friday',
      dueAt: '2026-11-20T09:00:00.000Z',
      assigneeContributorId: CONTRIBUTOR,
    }
    await expect(harness.service.create(OWNER, RELEASE, input)).resolves.toBe(TASK_ROW)
    expect(harness.prisma.releaseTask.create).toHaveBeenCalledWith({
      data: {
        releaseId: RELEASE,
        title: 'Pitch playlists',
        notes: 'Send by Friday',
        dueAt: new Date('2026-11-20T09:00:00.000Z'),
        assigneeContributorId: CONTRIBUTOR,
      },
      select: TASK_SELECT,
    })
    expect(harness.prisma.releaseContributor.findFirst).toHaveBeenCalledWith({
      where: { id: CONTRIBUTOR, releaseId: RELEASE },
      select: { id: true },
    })
  })

  it('stores missing optional fields as null without checking an assignee', async () => {
    await harness.service.create(OWNER, RELEASE, { title: 'Master' })
    expect(harness.prisma.releaseTask.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: {
          releaseId: RELEASE,
          title: 'Master',
          notes: null,
          dueAt: null,
          assigneeContributorId: null,
        },
      }),
    )
    expect(harness.prisma.releaseContributor.findFirst).not.toHaveBeenCalled()
  })

  it('rejects an assignee who is not credited on the release', async () => {
    harness.prisma.releaseContributor.findFirst.mockResolvedValue(null)
    const input = { title: 'Master', assigneeContributorId: CONTRIBUTOR }
    await expect(harness.service.create(OWNER, RELEASE, input)).rejects.toEqual(
      new BadRequestException(RELEASE_ERRORS.TASK_ASSIGNEE_INVALID),
    )
    expect(harness.prisma.releaseTask.create).not.toHaveBeenCalled()
  })

  it('reports a missing release before an invalid assignee', async () => {
    harness.prisma.release.findFirst.mockResolvedValue(null)
    harness.prisma.releaseContributor.findFirst.mockResolvedValue(null)
    const input = { title: 'Master', assigneeContributorId: CONTRIBUTOR }
    await expect(harness.service.create(OWNER, RELEASE, input)).rejects.toEqual(
      new NotFoundException(RELEASE_ERRORS.NOT_FOUND),
    )
    expect(harness.prisma.release.findFirst).toHaveBeenCalledWith(OWNED_RELEASE_QUERY)
  })
})

describe('ReleaseTasksService.remove', () => {
  it('deletes the task at the expected version and returns its id', async () => {
    await expect(
      harness.service.remove(OWNER, RELEASE, TASK, { expectedUpdatedAt: VERSION }),
    ).resolves.toEqual({ id: TASK })
    expect(harness.prisma.releaseTask.deleteMany).toHaveBeenCalledWith({
      where: { id: TASK, releaseId: RELEASE, updatedAt: new Date(VERSION) },
    })
    expect(harness.prisma.releaseTask.findFirst).not.toHaveBeenCalled()
  })

  it('reports a conflict when the task changed since it was read', async () => {
    harness.prisma.releaseTask.deleteMany.mockResolvedValue({ count: 0 })
    harness.prisma.releaseTask.findFirst.mockResolvedValue({ id: TASK } as never)
    await expect(
      harness.service.remove(OWNER, RELEASE, TASK, { expectedUpdatedAt: VERSION }),
    ).rejects.toEqual(new ConflictException(RELEASE_ERRORS.TASK_CHANGED))
    expect(harness.prisma.releaseTask.findFirst).toHaveBeenCalledWith({
      where: { id: TASK, releaseId: RELEASE },
      select: { id: true },
    })
  })

  it('reports a missing task when nothing matched and the task is gone', async () => {
    harness.prisma.releaseTask.deleteMany.mockResolvedValue({ count: 0 })
    harness.prisma.releaseTask.findFirst.mockResolvedValue(null)
    await expect(
      harness.service.remove(OWNER, RELEASE, TASK, { expectedUpdatedAt: VERSION }),
    ).rejects.toEqual(new NotFoundException(RELEASE_ERRORS.TASK_NOT_FOUND))
  })

  it('deletes nothing on a release the artist does not own', async () => {
    harness.prisma.release.findFirst.mockResolvedValue(null)
    await expect(
      harness.service.remove(OWNER, RELEASE, TASK, { expectedUpdatedAt: VERSION }),
    ).rejects.toBeInstanceOf(NotFoundException)
    expect(harness.prisma.releaseTask.deleteMany).not.toHaveBeenCalled()
  })
})
