import { beforeEach, describe, expect, it } from '@jest/globals'
import { ConflictException, NotFoundException } from '@nestjs/common'
import { RELEASE_ERRORS } from './errors'
import {
  ARTIST_ID,
  type ChangesHarness,
  CREATED_AT,
  changeRecord,
  createChangesHarness,
  PENDING_COVER,
  RELEASE_ID,
  REQUEST_ID,
} from './release-changes.service.fixtures'

describe('ReleaseChangesService.withdraw', () => {
  let h: ChangesHarness

  const withdraw = () => h.service.withdraw(ARTIST_ID, RELEASE_ID, REQUEST_ID)

  beforeEach(() => {
    h = createChangesHarness()
    h.tx.releaseChangeRequest.findFirst.mockResolvedValue({ id: REQUEST_ID } as never)
    h.tx.releaseChange.updateManyAndReturn.mockResolvedValue([
      { field: 'RELEASE_TITLE', proposedValue: 'Second light' },
      { field: 'RELEASE_COVER', proposedValue: PENDING_COVER },
    ] as never)
    h.tx.releaseChangeRequest.update.mockResolvedValue({
      id: REQUEST_ID,
      releaseId: RELEASE_ID,
      message: null,
      closedAt: CREATED_AT,
      createdAt: CREATED_AT,
      changes: [changeRecord({ status: 'WITHDRAWN', decidedAt: CREATED_AT })],
    } as never)
  })

  it('answers 404 when the release is missing', async () => {
    h.tx.$queryRaw.mockResolvedValue([] as never)

    await expect(withdraw()).rejects.toEqual(new NotFoundException(RELEASE_ERRORS.NOT_FOUND))
    expect(h.tx.releaseChangeRequest.findFirst).not.toHaveBeenCalled()
  })

  it('answers 404 for a request of another release', async () => {
    h.tx.releaseChangeRequest.findFirst.mockResolvedValue(null)

    await expect(withdraw()).rejects.toEqual(
      new NotFoundException(RELEASE_ERRORS.CHANGE_REQUEST_NOT_FOUND),
    )
    expect(h.tx.releaseChangeRequest.findFirst).toHaveBeenCalledWith({
      where: { id: REQUEST_ID, releaseId: RELEASE_ID },
      select: { id: true },
    })
    expect(h.tx.releaseChange.updateManyAndReturn).not.toHaveBeenCalled()
  })

  it('withdraws only pending changes and closes the request at the same moment', async () => {
    await withdraw()

    expect(h.tx.releaseChange.updateManyAndReturn).toHaveBeenCalledWith({
      where: { requestId: REQUEST_ID, status: 'PENDING' },
      data: { status: 'WITHDRAWN', pendingTarget: null, decidedAt: expect.any(Date) },
      select: { field: true, proposedValue: true },
    })
    expect(h.tx.releaseChangeRequest.update).toHaveBeenCalledWith({
      where: { id: REQUEST_ID },
      data: { closedAt: expect.any(Date) },
      select: expect.objectContaining({ id: true, closedAt: true }),
    })
    const [withdrawArgs] = h.tx.releaseChange.updateManyAndReturn.mock.calls[0] as unknown as [
      { data: { decidedAt: Date } },
    ]
    const [closeArgs] = h.tx.releaseChangeRequest.update.mock.calls[0] as unknown as [
      { data: { closedAt: Date } },
    ]
    expect(closeArgs.data.closedAt).toBe(withdrawArgs.data.decidedAt)
  })

  it('refuses a request with nothing left pending', async () => {
    h.tx.releaseChange.updateManyAndReturn.mockResolvedValue([] as never)

    await expect(withdraw()).rejects.toEqual(
      new ConflictException(RELEASE_ERRORS.CHANGE_NOT_PENDING),
    )
    expect(h.tx.releaseChangeRequest.update).not.toHaveBeenCalled()
    expect(h.storage.deleteObject).not.toHaveBeenCalled()
  })

  it('removes only the withdrawn proposed covers', async () => {
    await withdraw()

    expect(h.storage.deleteObject).toHaveBeenCalledTimes(1)
    expect(h.storage.deleteObject).toHaveBeenCalledWith(PENDING_COVER)
  })

  it('returns the closed request with client views of its changes', async () => {
    await expect(withdraw()).resolves.toEqual({
      id: REQUEST_ID,
      releaseId: RELEASE_ID,
      message: null,
      closedAt: CREATED_AT,
      createdAt: CREATED_AT,
      changes: [
        expect.objectContaining({ id: 'change-1', status: 'WITHDRAWN', recordingId: null }),
      ],
    })
  })
})

describe('ReleaseChangesService cancellation', () => {
  let h: ChangesHarness

  beforeEach(() => {
    h = createChangesHarness()
    h.tx.releaseChange.updateManyAndReturn.mockResolvedValue([
      { requestId: REQUEST_ID, proposedValue: PENDING_COVER },
      { requestId: REQUEST_ID, proposedValue: 'Second light' },
    ] as never)
  })

  it('cancels pending changes in the caller transaction and returns their covers', async () => {
    await expect(h.service.cancelPending(h.tx, RELEASE_ID)).resolves.toEqual([PENDING_COVER])
    expect(h.tx.releaseChange.updateManyAndReturn).toHaveBeenCalledWith(
      expect.objectContaining({ where: { releaseId: RELEASE_ID, status: 'PENDING' } }),
    )
    expect(h.prisma.$transaction).not.toHaveBeenCalled()
  })

  it('cancels in a transaction of its own, then removes the proposed covers', async () => {
    await h.service.cancelPendingNow(RELEASE_ID)

    expect(h.prisma.$transaction).toHaveBeenCalledTimes(1)
    expect(h.tx.releaseChange.updateManyAndReturn).toHaveBeenCalledWith(
      expect.objectContaining({ where: { releaseId: RELEASE_ID, status: 'PENDING' } }),
    )
    expect(h.storage.deleteObject).toHaveBeenCalledTimes(1)
    expect(h.storage.deleteObject).toHaveBeenCalledWith(PENDING_COVER)
  })

  it('discards the given proposed covers', async () => {
    await h.service.discardCovers([PENDING_COVER])

    expect(h.storage.deleteObject).toHaveBeenCalledWith(PENDING_COVER)
  })
})
