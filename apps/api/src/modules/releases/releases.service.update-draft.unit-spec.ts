import { beforeEach, describe, expect, it, jest } from '@jest/globals'
import { ConflictException } from '@nestjs/common'
import { ReleaseStatus } from '@prisma/client'
import { untypedSpy } from '@test/mocks'
import { RELEASE_SUMMARY_SELECT } from './orm'
import { lockOwnedDraft } from './release-draft-lock'
import { refreshReleaseType } from './release-type'
import {
  createReleasesHarness,
  ID,
  LOCKED_AT,
  OWNER,
  type ReleasesHarness,
  uniqueViolation,
  VERSION,
} from './releases.service.fixtures'

jest.mock('./release-draft-lock', () => ({ lockOwnedDraft: jest.fn() }))
jest.mock('./release-type', () => ({ refreshReleaseType: jest.fn() }))

const UPDATED = { id: ID, title: 'Updated' }
const REFRESHED = { id: ID, title: 'Updated', type: 'EP' }

describe('ReleasesService.updateDraft', () => {
  let h: ReleasesHarness

  const update = (input: object) =>
    h.service.updateDraft(OWNER, ID, { expectedUpdatedAt: VERSION, ...input } as never)

  /** The lifecycle statuses the draft lock accepted for this write. */
  const lockedStatuses = () => jest.mocked(lockOwnedDraft).mock.calls[0]?.[5]

  /** The data written to the release row. */
  const writtenData = () => h.tx.release.update.mock.calls[0]?.[0].data

  const lockAs = (status: ReleaseStatus) => {
    jest.mocked(lockOwnedDraft).mockResolvedValue({
      id: ID,
      status,
      updatedAt: LOCKED_AT,
    } as never)
  }

  beforeEach(() => {
    h = createReleasesHarness()
    jest.mocked(lockOwnedDraft).mockReset()
    jest.mocked(refreshReleaseType).mockReset()
    lockAs(ReleaseStatus.DRAFT)
    h.tx.release.update.mockResolvedValue(UPDATED as never)
    jest.mocked(refreshReleaseType).mockResolvedValue(REFRESHED as never)
  })

  it('lets a timing-only change through a draft or a ready release', async () => {
    await update({ scheduledAt: '2027-01-01T00:00:00.000Z' })

    expect(untypedSpy(lockOwnedDraft)).toHaveBeenCalledWith(h.tx, OWNER, ID, VERSION, {}, [
      ReleaseStatus.DRAFT,
      ReleaseStatus.READY,
    ])
  })

  it.each([
    ['title', { title: 'New' }],
    ['type', { type: 'ALBUM' }],
    ['upc', { upc: '036000291452' }],
    ['a cleared upc', { upc: null }],
    ['title with timing', { title: 'New', scheduledAt: null }],
  ])('limits a change of %s to drafts', async (_label, input) => {
    await update(input)

    expect(lockedStatuses()).toEqual([ReleaseStatus.DRAFT])
  })

  it('writes only the supplied fields and keeps the locked version', async () => {
    await update({ title: 'New', upc: '036000291452' })

    expect(h.tx.release.update).toHaveBeenCalledWith({
      where: { id: ID },
      data: { title: 'New', upc: '036000291452', updatedAt: LOCKED_AT },
      select: RELEASE_SUMMARY_SELECT,
    })
  })

  it('leaves omitted fields untouched', async () => {
    await update({ type: 'ALBUM' })

    expect(writtenData()).toEqual({ updatedAt: LOCKED_AT })
  })

  it('stores a planned instant as a date', async () => {
    await update({ scheduledAt: '2027-01-01T00:00:00.000Z' })

    expect(writtenData()).toEqual({
      scheduledAt: new Date('2027-01-01T00:00:00.000Z'),
      updatedAt: LOCKED_AT,
    })
  })

  it('clears the plan and the barcode on null', async () => {
    await update({ scheduledAt: null, upc: null })

    expect(writtenData()).toEqual({ scheduledAt: null, upc: null, updatedAt: LOCKED_AT })
  })

  it('re-derives the format of a draft from its recordings', async () => {
    await expect(update({ title: 'New' })).resolves.toBe(REFRESHED)
    expect(untypedSpy(refreshReleaseType)).toHaveBeenCalledWith(h.tx, UPDATED)
  })

  it('keeps the format of a ready release whose timing changed', async () => {
    lockAs(ReleaseStatus.READY)

    await expect(update({ scheduledAt: null })).resolves.toBe(UPDATED)
    expect(refreshReleaseType).not.toHaveBeenCalled()
  })

  it('turns a duplicate UPC into a conflict', async () => {
    h.tx.release.update.mockRejectedValue(uniqueViolation())

    await expect(update({ upc: '036000291452' })).rejects.toEqual(
      new ConflictException('This UPC is already used by another release'),
    )
  })

  it('passes other write failures through', async () => {
    const failure = new Error('connection lost')
    h.tx.release.update.mockRejectedValue(failure)

    await expect(update({ title: 'New' })).rejects.toBe(failure)
  })
})
