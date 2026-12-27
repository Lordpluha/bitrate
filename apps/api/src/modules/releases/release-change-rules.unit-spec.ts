import type { StorageService } from '@infra/storage/storage.types'
import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals'
import { BadRequestException, Logger } from '@nestjs/common'
import { ReleaseChangeField, ReleaseStatus, ReleaseUnpublishedBy } from '@prisma/client'
import { type DeepMockProxy, mockDeep } from 'jest-mock-extended'
import {
  acceptsChanges,
  pendingTarget,
  removePendingCovers,
  storePendingCover,
} from './release-change-rules'
import { MAX_RELEASE_COVER_BYTES } from './release-media.interceptors'

const PNG_HEADER = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0])

const pngUpload = (size: number): Express.Multer.File =>
  ({ buffer: PNG_HEADER, size, mimetype: 'image/png' }) as Express.Multer.File

describe('acceptsChanges', () => {
  const release = (
    status: ReleaseStatus,
    unpublishedBy: ReleaseUnpublishedBy | null = null,
    isDemo = false,
  ) => ({ status, unpublishedBy, isDemo })

  it('accepts a live release', () => {
    expect(acceptsChanges(release(ReleaseStatus.RELEASED))).toBe(true)
  })

  it('refuses a demo even when it is live', () => {
    expect(acceptsChanges(release(ReleaseStatus.RELEASED, null, true))).toBe(false)
  })

  it('refuses a demo its artist took offline', () => {
    expect(
      acceptsChanges(release(ReleaseStatus.UNPUBLISHED, ReleaseUnpublishedBy.ARTIST, true)),
    ).toBe(false)
  })

  it('accepts a release its artist took offline', () => {
    expect(acceptsChanges(release(ReleaseStatus.UNPUBLISHED, ReleaseUnpublishedBy.ARTIST))).toBe(
      true,
    )
  })

  it('refuses a release Bitrate took down', () => {
    expect(acceptsChanges(release(ReleaseStatus.UNPUBLISHED, ReleaseUnpublishedBy.ADMIN))).toBe(
      false,
    )
  })

  it('refuses a draft even with an artist unpublish marker', () => {
    expect(acceptsChanges(release(ReleaseStatus.DRAFT, ReleaseUnpublishedBy.ARTIST))).toBe(false)
  })
})

describe('pendingTarget', () => {
  it('scopes a recording title to its recording', () => {
    expect(pendingTarget(ReleaseChangeField.RECORDING_TITLE, 'draft-1')).toBe(
      'RECORDING_TITLE:draft-1',
    )
  })

  it('uses the bare field for release-wide changes', () => {
    expect(pendingTarget(ReleaseChangeField.RELEASE_TITLE, 'draft-1')).toBe('RELEASE_TITLE')
    expect(pendingTarget(ReleaseChangeField.RELEASE_COVER)).toBe('RELEASE_COVER')
  })
})

describe('storePendingCover', () => {
  let storage: DeepMockProxy<StorageService>

  beforeEach(() => {
    storage = mockDeep<StorageService>()
  })

  it('stores a valid cover privately under a generated key', async () => {
    const file = pngUpload(PNG_HEADER.length)

    const key = await storePendingCover(storage, file)

    expect(key).toMatch(/^releases\/pending-covers\/[0-9a-f-]{36}\.png$/)
    expect(storage.upload).toHaveBeenCalledWith(key, file.buffer, 'image/png')
  })

  it('rejects a cover above the release cover size limit without storing it', async () => {
    await expect(
      storePendingCover(storage, pngUpload(MAX_RELEASE_COVER_BYTES + 1)),
    ).rejects.toThrow(BadRequestException)
    expect(storage.upload).not.toHaveBeenCalled()
  })
})

describe('removePendingCovers', () => {
  let storage: DeepMockProxy<StorageService>
  let warn: jest.SpiedFunction<Logger['warn']>

  beforeEach(() => {
    storage = mockDeep<StorageService>()
    warn = jest.spyOn(Logger.prototype, 'warn').mockImplementation(() => undefined)
  })

  afterEach(() => {
    warn.mockRestore()
  })

  it('deletes only private cover keys and ignores empty or public values', async () => {
    await removePendingCovers(storage, [
      'releases/pending-covers/a.png',
      null,
      undefined,
      '/static/releases/covers/old.jpg',
      'New title',
      'releases/pending-covers/b.webp',
    ])

    expect(storage.deleteObject).toHaveBeenCalledTimes(2)
    expect(storage.deleteObject).toHaveBeenCalledWith('releases/pending-covers/a.png')
    expect(storage.deleteObject).toHaveBeenCalledWith('releases/pending-covers/b.webp')
  })

  it('keeps going and warns when a removal fails', async () => {
    storage.deleteObject.mockRejectedValueOnce(new Error('gone'))

    await expect(
      removePendingCovers(storage, [
        'releases/pending-covers/a.png',
        'releases/pending-covers/b.png',
      ]),
    ).resolves.toBeUndefined()

    expect(storage.deleteObject).toHaveBeenCalledTimes(2)
    expect(warn).toHaveBeenCalledTimes(1)
  })
})
