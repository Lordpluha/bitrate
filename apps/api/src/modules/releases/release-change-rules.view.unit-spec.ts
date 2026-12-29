import type { StorageService } from '@infra/storage/storage.types'
import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals'
import { type Prisma, ReleaseChangeField, ReleaseChangeStatus } from '@prisma/client'
import { type DeepMockProxy, mockDeep } from 'jest-mock-extended'
import {
  cancelPendingChanges,
  type ReleaseChangeRecord,
  toChangeView,
} from './release-change-rules'

const PENDING_COVER = 'releases/pending-covers/new.png'
const PUBLIC_COVER = '/static/releases/covers/new.png'
const SIGNED = 'https://api.example/storage/signed'
const CREATED_AT = new Date('2026-11-01T10:00:00Z')

const record = (overrides: Partial<ReleaseChangeRecord>): ReleaseChangeRecord => ({
  id: 'change-1',
  requestId: 'request-1',
  field: ReleaseChangeField.RELEASE_COVER,
  draftId: null,
  previousValue: null,
  proposedValue: PENDING_COVER,
  status: ReleaseChangeStatus.PENDING,
  reason: null,
  decidedAt: null,
  createdAt: CREATED_AT,
  ...overrides,
})

describe('toChangeView', () => {
  let storage: DeepMockProxy<StorageService>

  beforeEach(() => {
    storage = mockDeep<StorageService>()
    storage.getPresignedUrl.mockResolvedValue(SIGNED)
  })

  it('renames draftId to recordingId and keeps a title proposal as is', async () => {
    const change = record({
      field: ReleaseChangeField.RECORDING_TITLE,
      draftId: 'draft-1',
      proposedValue: 'Night drive (Edit)',
    })

    await expect(toChangeView(storage, change)).resolves.toEqual({
      id: 'change-1',
      requestId: 'request-1',
      field: ReleaseChangeField.RECORDING_TITLE,
      recordingId: 'draft-1',
      previousValue: null,
      proposedValue: 'Night drive (Edit)',
      status: ReleaseChangeStatus.PENDING,
      reason: null,
      decidedAt: null,
      createdAt: CREATED_AT,
    })
    expect(storage.getPresignedUrl).not.toHaveBeenCalled()
  })

  it('keeps a non-cover proposal that looks like a private key unsigned', async () => {
    const view = await toChangeView(
      storage,
      record({ field: ReleaseChangeField.RELEASE_TITLE, status: ReleaseChangeStatus.REJECTED }),
    )
    expect(view.proposedValue).toBe(PENDING_COVER)
  })

  it('returns the public path of an approved cover', async () => {
    const view = await toChangeView(
      storage,
      record({ status: ReleaseChangeStatus.APPROVED, proposedValue: PUBLIC_COVER }),
    )
    expect(view.proposedValue).toBe(PUBLIC_COVER)
    expect(view.recordingId).toBeNull()
    expect(storage.getPresignedUrl).not.toHaveBeenCalled()
  })

  it('signs a pending private cover for fifteen minutes', async () => {
    const view = await toChangeView(storage, record({}))
    expect(view).toMatchObject({ id: 'change-1', proposedValue: SIGNED })
    expect(storage.getPresignedUrl).toHaveBeenCalledWith(PENDING_COVER, 900)
  })

  it.each([
    ReleaseChangeStatus.REJECTED,
    ReleaseChangeStatus.WITHDRAWN,
    ReleaseChangeStatus.CANCELLED,
  ])('hides a %s cover because its file is gone', async (status) => {
    const view = await toChangeView(storage, record({ status }))
    expect(view).toMatchObject({ id: 'change-1', status, proposedValue: null })
    expect(storage.getPresignedUrl).not.toHaveBeenCalled()
  })

  it('hides a pending cover whose value is not a private key', async () => {
    const view = await toChangeView(storage, record({ proposedValue: PUBLIC_COVER }))
    expect(view).toMatchObject({ id: 'change-1', proposedValue: null })
    expect(storage.getPresignedUrl).not.toHaveBeenCalled()
  })
})

describe('cancelPendingChanges', () => {
  const NOW = new Date('2026-12-01T12:00:00Z')
  let tx: DeepMockProxy<Prisma.TransactionClient>

  beforeEach(() => {
    jest.useFakeTimers({ now: NOW })
    tx = mockDeep<Prisma.TransactionClient>()
  })

  afterEach(() => {
    jest.useRealTimers()
  })

  it('cancels pending changes, closes their requests once and returns private covers', async () => {
    tx.releaseChange.updateManyAndReturn.mockResolvedValue([
      { requestId: 'request-1', proposedValue: PENDING_COVER },
      { requestId: 'request-1', proposedValue: 'New title' },
      { requestId: 'request-2', proposedValue: 'releases/pending-covers/other.webp' },
    ] as never)

    await expect(cancelPendingChanges(tx, 'release-1')).resolves.toEqual([
      PENDING_COVER,
      'releases/pending-covers/other.webp',
    ])

    expect(tx.releaseChange.updateManyAndReturn).toHaveBeenCalledWith({
      where: { releaseId: 'release-1', status: ReleaseChangeStatus.PENDING },
      data: { status: ReleaseChangeStatus.CANCELLED, pendingTarget: null, decidedAt: NOW },
      select: { requestId: true, proposedValue: true },
    })
    expect(tx.releaseChangeRequest.updateMany).toHaveBeenCalledWith({
      where: { id: { in: ['request-1', 'request-2'] } },
      data: { closedAt: NOW },
    })
  })

  it('touches no request when nothing was pending', async () => {
    tx.releaseChange.updateManyAndReturn.mockResolvedValue([] as never)

    await expect(cancelPendingChanges(tx, 'release-1')).resolves.toEqual([])
    expect(tx.releaseChangeRequest.updateMany).not.toHaveBeenCalled()
  })
})
