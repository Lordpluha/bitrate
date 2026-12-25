import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals'
import { ConflictException, NotFoundException } from '@nestjs/common'
import { type Prisma, ReleaseStatus } from '@prisma/client'
import { mockDeep } from 'jest-mock-extended'
import { RELEASE_ERRORS } from './errors'
import { RELEASE_SUMMARY_SELECT } from './orm'
import { lockOwnedDraft } from './release-draft-lock'

const OWNER = '019a0000-0000-7000-8000-000000000001'
const ID = '019a0000-0000-7000-8000-000000000002'
const EXPECTED = '2026-11-09T10:00:00.000Z'
const EXPECTED_MS = Date.parse(EXPECTED)
const LOCKED = { id: ID, title: 'Locked draft' }

describe('lockOwnedDraft', () => {
  const tx = mockDeep<Prisma.TransactionClient>()

  beforeEach(() => {
    tx.release.updateManyAndReturn.mockResolvedValue([LOCKED] as never)
  })

  afterEach(() => {
    jest.useRealTimers()
    jest.resetAllMocks()
  })

  function expectUpdate(args: Record<string, unknown>) {
    expect(tx.release.updateManyAndReturn).toHaveBeenCalledWith(expect.objectContaining(args))
  }

  function expectWhereStatus(status: unknown) {
    expectUpdate({ where: expect.objectContaining({ status }) })
  }

  it('returns the locked release and matches an owned draft at the expected version', async () => {
    await expect(lockOwnedDraft(tx, OWNER, ID, EXPECTED, { title: 'New' })).resolves.toBe(LOCKED)

    expectUpdate({
      where: {
        id: ID,
        ownerArtistId: OWNER,
        deletedAt: null,
        status: ReleaseStatus.DRAFT,
        updatedAt: new Date(EXPECTED),
      },
      data: expect.objectContaining({ title: 'New' }),
      select: RELEASE_SUMMARY_SELECT,
    })
    expect(tx.release.findFirst).not.toHaveBeenCalled()
  })

  it('matches any of several allowed statuses', async () => {
    await lockOwnedDraft(tx, OWNER, ID, EXPECTED, {}, [
      ReleaseStatus.DRAFT,
      ReleaseStatus.SCHEDULED,
    ])

    expectWhereStatus({ in: [ReleaseStatus.DRAFT, ReleaseStatus.SCHEDULED] })
  })

  it('uses the single given status directly', async () => {
    await lockOwnedDraft(tx, OWNER, ID, EXPECTED, {}, [ReleaseStatus.SCHEDULED])

    expectWhereStatus(ReleaseStatus.SCHEDULED)
  })

  it('bumps the version to now when the clock is past the expected version', async () => {
    jest.useFakeTimers({ now: EXPECTED_MS + 60_000 })

    await lockOwnedDraft(tx, OWNER, ID, EXPECTED)

    expectUpdate({ data: { updatedAt: new Date(EXPECTED_MS + 60_000) } })
  })

  it('bumps the version just past the expected one when the clock lags behind', async () => {
    jest.useFakeTimers({ now: EXPECTED_MS - 60_000 })

    await lockOwnedDraft(tx, OWNER, ID, EXPECTED)

    expectUpdate({ data: { updatedAt: new Date(EXPECTED_MS + 1) } })
  })

  it('reports 404 when the release is not visible to the artist', async () => {
    tx.release.updateManyAndReturn.mockResolvedValue([])
    tx.release.findFirst.mockResolvedValue(null)

    const lock = lockOwnedDraft(tx, OWNER, ID, EXPECTED)

    await expect(lock).rejects.toBeInstanceOf(NotFoundException)
    await expect(lock).rejects.toThrow(RELEASE_ERRORS.NOT_FOUND)
    expect(tx.release.findFirst).toHaveBeenCalledWith({
      where: { id: ID, ownerArtistId: OWNER, deletedAt: null },
      select: { id: true },
    })
  })

  it('reports 409 when the visible release changed or left the draft state', async () => {
    tx.release.updateManyAndReturn.mockResolvedValue([])
    tx.release.findFirst.mockResolvedValue({ id: ID } as never)

    const lock = lockOwnedDraft(tx, OWNER, ID, EXPECTED)

    await expect(lock).rejects.toBeInstanceOf(ConflictException)
    await expect(lock).rejects.toThrow(RELEASE_ERRORS.CHANGED_OR_NOT_DRAFT)
  })
})
