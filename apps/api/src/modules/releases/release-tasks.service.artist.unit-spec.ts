import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals'
import { ReleaseTaskStatus } from '@prisma/client'
import { untypedSpy } from '@test/mocks'
import { TASK_SELECT } from './orm'
import {
  createReleaseTasksHarness,
  EXPECTED_ORDER,
  NOW,
  OWNER,
  TASK_ROW,
} from './release-tasks.service.fixtures'

/** One `groupBy` row: how many tasks have a status. */
type StatusCount = { status: ReleaseTaskStatus; _count: { _all: number } }

const OWNED = { release: { ownerArtistId: OWNER, deletedAt: null } }

let harness: ReturnType<typeof createReleaseTasksHarness>

beforeEach(() => {
  jest.useFakeTimers({ doNotFake: ['nextTick', 'queueMicrotask'], now: NOW })
  harness = createReleaseTasksHarness()
  harness.prisma.releaseTask.findMany.mockResolvedValue([TASK_ROW] as never)
  harness.prisma.releaseTask.count.mockResolvedValueOnce(7).mockResolvedValueOnce(2)
  const groupBy = harness.prisma.releaseTask.groupBy as unknown as jest.Mock<
    () => Promise<StatusCount[]>
  >
  groupBy.mockResolvedValue([
    { status: ReleaseTaskStatus.TODO, _count: { _all: 4 } },
    { status: ReleaseTaskStatus.DONE, _count: { _all: 3 } },
  ])
})

afterEach(() => {
  jest.useRealTimers()
})

function listedWhere() {
  const [call] = harness.prisma.releaseTask.findMany.mock.calls
  return call?.[0]?.where
}

describe('ReleaseTasksService.listForArtist', () => {
  it('pages tasks across owned releases with per-status and overdue counts', async () => {
    await expect(harness.service.listForArtist(OWNER, { page: 2, limit: 5 })).resolves.toEqual({
      data: [TASK_ROW],
      total: 7,
      page: 2,
      limit: 5,
      counts: { TODO: 4, IN_PROGRESS: 0, DONE: 3, overdue: 2 },
    })
    expect(harness.prisma.releaseTask.findMany).toHaveBeenCalledWith({
      where: OWNED,
      select: { ...TASK_SELECT, release: { select: { id: true, title: true, status: true } } },
      orderBy: EXPECTED_ORDER,
      skip: 5,
      take: 5,
    })
    expect(listedWhere()).toStrictEqual(OWNED)
    expect(harness.prisma.releaseTask.count).toHaveBeenNthCalledWith(1, { where: OWNED })
    expect(untypedSpy(harness.prisma.releaseTask.groupBy)).toHaveBeenCalledWith({
      by: ['status'],
      where: OWNED,
      _count: { _all: true },
    })
    expect(harness.prisma.releaseTask.count).toHaveBeenNthCalledWith(2, {
      where: { ...OWNED, status: { not: ReleaseTaskStatus.DONE }, dueAt: { lt: NOW } },
    })
  })

  it('treats OPEN as every task not yet done', async () => {
    await harness.service.listForArtist(OWNER, { status: 'OPEN' })
    expect(listedWhere()).toStrictEqual({ ...OWNED, status: { not: ReleaseTaskStatus.DONE } })
  })

  it('filters by an exact status', async () => {
    await harness.service.listForArtist(OWNER, { status: ReleaseTaskStatus.IN_PROGRESS })
    expect(listedWhere()).toStrictEqual({ ...OWNED, status: ReleaseTaskStatus.IN_PROGRESS })
    expect(harness.prisma.releaseTask.count).toHaveBeenNthCalledWith(1, {
      where: { ...OWNED, status: ReleaseTaskStatus.IN_PROGRESS },
    })
  })

  it('keeps per-status counts unfiltered by the status filter', async () => {
    await harness.service.listForArtist(OWNER, { status: ReleaseTaskStatus.DONE })
    expect(harness.prisma.releaseTask.groupBy).toHaveBeenCalledWith(
      expect.objectContaining({ where: OWNED }),
    )
  })
})
