import { beforeEach, describe, expect, it } from '@jest/globals'
import { BadRequestException, ConflictException, NotFoundException } from '@nestjs/common'
import { Prisma } from '@prisma/client'
import { RELEASE_ERRORS } from './errors'
import {
  ARTIST_ID,
  type ChangesHarness,
  coverFile,
  createChangesHarness,
  live,
  OLD_COVER,
  RELEASE_ID,
  REQUEST_ID,
  SIGNED_URL,
} from './release-changes.service.fixtures'

const PENDING_KEY = /^releases\/pending-covers\/[0-9a-f-]{36}\.png$/

describe('ReleaseChangesService.submit', () => {
  let h: ChangesHarness

  const submit = (input: object, cover?: Express.Multer.File) =>
    h.service.submit(ARTIST_ID, RELEASE_ID, input as never, cover)

  /** The changes handed to `releaseChangeRequest.create`. */
  const createdChanges = () => {
    const [args] = h.tx.releaseChangeRequest.create.mock.calls[0] as unknown as [
      { data: { releaseId: string; changes: { create: object[] } } },
    ]
    return args.data.changes.create
  }

  /** The storage key the cover was uploaded under. */
  const uploadedKey = () => h.storage.upload.mock.calls[0]?.[0] ?? ''

  beforeEach(() => {
    h = createChangesHarness()
  })

  it.each([
    ['nothing', {}],
    ['an empty recording list', { recordings: [] }],
  ])('refuses a submission with %s and no cover', async (_, input) => {
    await expect(submit(input)).rejects.toEqual(
      new BadRequestException(RELEASE_ERRORS.CHANGES_EMPTY),
    )
    expect(h.prisma.$transaction).not.toHaveBeenCalled()
    expect(h.storage.upload).not.toHaveBeenCalled()
  })

  it('queues a release title change against the current title', async () => {
    await submit({ title: 'Second light' })

    expect(h.storage.upload).not.toHaveBeenCalled()
    expect(h.tx.releaseChangeRequest.create).toHaveBeenCalledWith({
      data: {
        releaseId: RELEASE_ID,
        changes: {
          create: [
            {
              field: 'RELEASE_TITLE',
              pendingTarget: 'RELEASE_TITLE',
              previousValue: live.title,
              proposedValue: 'Second light',
              releaseId: RELEASE_ID,
            },
          ],
        },
      },
      select: expect.objectContaining({ id: true, changes: expect.anything() }),
    })
    expect(createdChanges()[0]).not.toHaveProperty('draftId')
    expect(h.tx.artistTrackDraft.findMany).not.toHaveBeenCalled()
  })

  it('stores a cover privately and queues it against the current cover', async () => {
    await submit({}, coverFile)

    expect(uploadedKey()).toMatch(PENDING_KEY)
    expect(h.storage.upload).toHaveBeenCalledWith(uploadedKey(), coverFile.buffer, 'image/png')
    expect(createdChanges()).toEqual([
      {
        field: 'RELEASE_COVER',
        pendingTarget: 'RELEASE_COVER',
        previousValue: OLD_COVER,
        proposedValue: uploadedKey(),
        releaseId: RELEASE_ID,
      },
    ])
  })

  it('queues the title before the cover', async () => {
    await submit({ title: 'Second light' }, coverFile)

    expect(createdChanges()).toEqual([
      expect.objectContaining({ field: 'RELEASE_TITLE' }),
      expect.objectContaining({ field: 'RELEASE_COVER' }),
    ])
  })

  it('returns the request with client views of its changes', async () => {
    const result = await submit({ title: 'Second light' }, coverFile)

    expect(result).toEqual(
      expect.objectContaining({ id: REQUEST_ID, releaseId: RELEASE_ID, closedAt: null }),
    )
    expect(result.changes).toEqual([
      expect.objectContaining({ field: 'RELEASE_TITLE', proposedValue: 'Second light' }),
      expect.objectContaining({ field: 'RELEASE_COVER', proposedValue: SIGNED_URL }),
    ])
    expect(h.storage.deleteObject).not.toHaveBeenCalled()
  })

  it('refuses a title that equals the current one', async () => {
    await expect(submit({ title: live.title })).rejects.toEqual(
      new ConflictException(RELEASE_ERRORS.CHANGE_UNCHANGED),
    )
    expect(h.tx.releaseChangeRequest.create).not.toHaveBeenCalled()
  })

  it('answers 404 and removes the stored cover when the release is missing', async () => {
    h.tx.$queryRaw.mockResolvedValue([] as never)

    await expect(submit({}, coverFile)).rejects.toEqual(
      new NotFoundException(RELEASE_ERRORS.NOT_FOUND),
    )
    expect(h.storage.deleteObject).toHaveBeenCalledWith(uploadedKey())
  })

  it('refuses changes to a release that does not accept them', async () => {
    h.tx.$queryRaw.mockResolvedValue([{ ...live, isDemo: true }] as never)

    await expect(submit({ title: 'Second light' })).rejects.toEqual(
      new ConflictException(RELEASE_ERRORS.CHANGES_NOT_ALLOWED),
    )
    expect(h.tx.releaseChangeRequest.create).not.toHaveBeenCalled()
  })

  it('reports a change already pending for the same target as a conflict', async () => {
    h.tx.releaseChangeRequest.create.mockRejectedValue(
      new Prisma.PrismaClientKnownRequestError('Unique constraint failed', {
        code: 'P2002',
        clientVersion: 'test',
      }),
    )

    await expect(submit({}, coverFile)).rejects.toEqual(
      new ConflictException(RELEASE_ERRORS.CHANGE_ALREADY_PENDING),
    )
    expect(h.storage.deleteObject).toHaveBeenCalledWith(uploadedKey())
  })

  it('rethrows any other failure unchanged', async () => {
    const failure = new Error('database down')
    h.tx.releaseChangeRequest.create.mockRejectedValue(failure)

    await expect(submit({ title: 'Second light' })).rejects.toBe(failure)
    expect(h.storage.deleteObject).not.toHaveBeenCalled()
  })
})
