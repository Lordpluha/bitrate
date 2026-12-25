import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals'
import { BadRequestException, ConflictException, NotFoundException } from '@nestjs/common'
import { ReleaseTaskStatus } from '@prisma/client'
import { RELEASE_ERRORS } from './errors'
import { TASK_SELECT } from './orm'
import {
  CONTRIBUTOR,
  createReleaseTasksHarness,
  NOW,
  OWNER,
  RELEASE,
  TASK,
  TASK_ROW,
  VERSION,
} from './release-tasks.service.fixtures'

type UpdateInput = Parameters<ReturnType<typeof createReleaseTasksHarness>['service']['update']>[3]

let harness: ReturnType<typeof createReleaseTasksHarness>

beforeEach(() => {
  jest.useFakeTimers({ doNotFake: ['nextTick', 'queueMicrotask'], now: NOW })
  harness = createReleaseTasksHarness()
})

afterEach(() => {
  jest.useRealTimers()
})

async function updateData(input: Omit<UpdateInput, 'expectedUpdatedAt'>) {
  await harness.service.update(OWNER, RELEASE, TASK, { expectedUpdatedAt: VERSION, ...input })
  const [call] = harness.prisma.releaseTask.updateManyAndReturn.mock.calls
  return call?.[0].data
}

describe('ReleaseTasksService.update', () => {
  it('writes the task at the expected version and returns it', async () => {
    await expect(
      harness.service.update(OWNER, RELEASE, TASK, { expectedUpdatedAt: VERSION, title: 'New' }),
    ).resolves.toBe(TASK_ROW)
    expect(harness.prisma.releaseTask.updateManyAndReturn).toHaveBeenCalledWith({
      where: { id: TASK, releaseId: RELEASE, updatedAt: new Date(VERSION) },
      data: { title: 'New', updatedAt: NOW },
      select: TASK_SELECT,
    })
    expect(harness.prisma.releaseTask.findFirst).not.toHaveBeenCalled()
  })

  it('changes only the status when only the status is sent', async () => {
    await expect(updateData({ status: ReleaseTaskStatus.IN_PROGRESS })).resolves.toStrictEqual({
      status: ReleaseTaskStatus.IN_PROGRESS,
      completedAt: null,
      updatedAt: NOW,
    })
  })

  it('stamps the completion time when the task is done', async () => {
    await expect(updateData({ status: ReleaseTaskStatus.DONE })).resolves.toStrictEqual({
      status: ReleaseTaskStatus.DONE,
      completedAt: NOW,
      updatedAt: NOW,
    })
  })

  it('writes every sent field, parsing the deadline', async () => {
    await expect(
      updateData({
        title: 'Mix',
        notes: 'Stems in drive',
        dueAt: '2026-11-20T09:00:00.000Z',
        assigneeContributorId: CONTRIBUTOR,
      }),
    ).resolves.toStrictEqual({
      title: 'Mix',
      notes: 'Stems in drive',
      dueAt: new Date('2026-11-20T09:00:00.000Z'),
      assigneeContributorId: CONTRIBUTOR,
      updatedAt: NOW,
    })
  })

  it('clears notes, deadline and assignee sent as null', async () => {
    await expect(
      updateData({ notes: null, dueAt: null, assigneeContributorId: null }),
    ).resolves.toStrictEqual({
      notes: null,
      dueAt: null,
      assigneeContributorId: null,
      updatedAt: NOW,
    })
    expect(harness.prisma.releaseContributor.findFirst).not.toHaveBeenCalled()
  })

  it('moves the version past a read version that is ahead of the clock', async () => {
    const ahead = '2026-11-10T12:00:05.000Z'
    await harness.service.update(OWNER, RELEASE, TASK, { expectedUpdatedAt: ahead, title: 'X' })
    expect(harness.prisma.releaseTask.updateManyAndReturn).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ updatedAt: new Date('2026-11-10T12:00:05.001Z') }),
      }),
    )
  })

  it('reports a conflict when the task changed since it was read', async () => {
    harness.prisma.releaseTask.updateManyAndReturn.mockResolvedValue([])
    harness.prisma.releaseTask.findFirst.mockResolvedValue({ id: TASK } as never)
    await expect(
      harness.service.update(OWNER, RELEASE, TASK, { expectedUpdatedAt: VERSION, title: 'X' }),
    ).rejects.toEqual(new ConflictException(RELEASE_ERRORS.TASK_CHANGED))
  })

  it('reports a missing task when nothing matched and the task is gone', async () => {
    harness.prisma.releaseTask.updateManyAndReturn.mockResolvedValue([])
    harness.prisma.releaseTask.findFirst.mockResolvedValue(null)
    await expect(
      harness.service.update(OWNER, RELEASE, TASK, { expectedUpdatedAt: VERSION, title: 'X' }),
    ).rejects.toEqual(new NotFoundException(RELEASE_ERRORS.TASK_NOT_FOUND))
  })

  it('rejects an assignee who is not credited and writes nothing', async () => {
    harness.prisma.releaseContributor.findFirst.mockResolvedValue(null)
    await expect(
      harness.service.update(OWNER, RELEASE, TASK, {
        expectedUpdatedAt: VERSION,
        assigneeContributorId: CONTRIBUTOR,
      }),
    ).rejects.toEqual(new BadRequestException(RELEASE_ERRORS.TASK_ASSIGNEE_INVALID))
    expect(harness.prisma.releaseTask.updateManyAndReturn).not.toHaveBeenCalled()
  })
})
