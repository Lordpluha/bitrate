import { beforeEach, describe, expect, it } from '@jest/globals'
import { BadRequestException, ConflictException } from '@nestjs/common'
import { RELEASE_ERRORS } from './errors'
import { COVER_PATH_PREFIX, coverName } from './release-cover.service'
import {
  createReleaseCoverHarness,
  ID,
  LOCKED,
  OLD_COVER,
  OLD_NAME,
  OWNER,
  pngFile,
  VERSION,
} from './release-cover.service.fixtures'
import { MAX_RELEASE_COVER_BYTES } from './release-media.interceptors'

describe('coverName', () => {
  it('returns the stored file name of an uploaded cover', () => {
    expect(coverName(`${COVER_PATH_PREFIX}abc.png`)).toBe('abc.png')
  })

  it('returns null for a missing cover', () => {
    expect(coverName(null)).toBeNull()
  })

  it('returns null for a demo or external cover', () => {
    expect(coverName('https://cdn.example.com/abc.png')).toBeNull()
  })
})

describe('ReleaseCoverService.uploadCover', () => {
  let harness: ReturnType<typeof createReleaseCoverHarness>

  beforeEach(() => {
    harness = createReleaseCoverHarness()
  })

  it('rejects a request without a file and stores nothing', async () => {
    await expect(harness.service.uploadCover(OWNER, ID, undefined, VERSION)).rejects.toEqual(
      new BadRequestException(RELEASE_ERRORS.COVER_FILE_REQUIRED),
    )
    expect(harness.storage.upload).not.toHaveBeenCalled()
  })

  it('rejects an image over the release cover size limit', async () => {
    const file = pngFile(MAX_RELEASE_COVER_BYTES + 1)
    await expect(harness.service.uploadCover(OWNER, ID, file, VERSION)).rejects.toBeInstanceOf(
      BadRequestException,
    )
    expect(harness.storage.upload).not.toHaveBeenCalled()
  })

  it('stores the image, points the draft at it and returns the locked release', async () => {
    const result = await harness.service.uploadCover(OWNER, ID, pngFile(), VERSION)

    const [key] = harness.storage.upload.mock.calls[0] ?? []
    const name = String(key).replace('releases/covers/', '')
    expect(result).toEqual({ release: LOCKED, cover: `${COVER_PATH_PREFIX}${name}` })
    expect(harness.tx.release.updateManyAndReturn).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({ id: ID, ownerArtistId: OWNER }),
        data: expect.objectContaining({ cover: `${COVER_PATH_PREFIX}${name}` }),
      }),
    )
  })

  it('reads the replaced cover of the owned, live release only', async () => {
    await harness.service.uploadCover(OWNER, ID, pngFile(), VERSION)
    expect(harness.tx.release.findFirst).toHaveBeenCalledWith({
      where: { id: ID, ownerArtistId: OWNER, deletedAt: null },
      select: { cover: true },
    })
  })

  it('deletes the replaced uploaded cover after the swap', async () => {
    await harness.service.uploadCover(OWNER, ID, pngFile(), VERSION)
    expect(harness.storage.deleteObject).toHaveBeenCalledTimes(1)
    expect(harness.storage.deleteObject).toHaveBeenCalledWith(`releases/covers/${OLD_NAME}`)
  })

  it('removes the new image and rethrows when the draft lock fails', async () => {
    harness.tx.release.updateManyAndReturn.mockResolvedValue([] as never)
    harness.tx.release.findFirst
      .mockResolvedValueOnce({ cover: OLD_COVER } as never)
      .mockResolvedValueOnce({ id: ID } as never)

    await expect(harness.service.uploadCover(OWNER, ID, pngFile(), VERSION)).rejects.toEqual(
      new ConflictException(RELEASE_ERRORS.CHANGED_OR_NOT_DRAFT),
    )
    const [key] = harness.storage.upload.mock.calls[0] ?? []
    if (!key) throw new Error('No image was uploaded')
    expect(harness.storage.deleteObject).toHaveBeenCalledTimes(1)
    expect(harness.storage.deleteObject).toHaveBeenCalledWith(key)
  })
})
