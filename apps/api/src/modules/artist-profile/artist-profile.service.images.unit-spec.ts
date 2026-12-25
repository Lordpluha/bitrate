import { beforeEach, describe, expect, it } from '@jest/globals'
import { BadRequestException, ConflictException } from '@nestjs/common'
import { resetPrismaMock } from '@test/mocks'
import {
  makeProfileService,
  type ProfileServiceHarness,
  pngUpload,
  profileRecord,
  version,
} from './__tests__/fixtures/artist-profile.service.fixtures'

const input = { expectedUpdatedAt: version.toISOString() }
const TEN_MIB = 10 * 1024 * 1024

describe('ArtistProfileService.uploadImage', () => {
  let h: ProfileServiceHarness

  beforeEach(() => {
    resetPrismaMock()
    h = makeProfileService()
    h.prisma.artist.findFirst.mockResolvedValue(
      profileRecord({
        avatar: '/static/artists/avatars/old-avatar.png',
        backgroundImage: '/static/artists/backgrounds/old-bg.png',
      }) as never,
    )
    h.prisma.artist.updateManyAndReturn.mockResolvedValue([profileRecord()] as never)
  })

  const lastData = () => h.prisma.artist.updateManyAndReturn.mock.calls.at(-1)?.[0].data
  const uploadedKey = () => String(h.storage.upload.mock.calls[0]?.[0])

  it('requires a file', async () => {
    await expect(
      h.service.uploadImage('artist-1', 'avatar', undefined, input),
    ).rejects.toBeInstanceOf(BadRequestException)
    expect(h.storage.upload).not.toHaveBeenCalled()
  })

  it('stores an avatar, points the profile at it and drops the old one', async () => {
    await h.service.uploadImage('artist-1', 'avatar', pngUpload(), input)

    expect(uploadedKey()).toMatch(/^artists\/avatars\/[0-9a-f-]{36}\.png$/)
    expect(lastData()).toMatchObject({ avatar: `/static/${uploadedKey()}` })
    expect(lastData()).not.toHaveProperty('backgroundImage')
    expect(h.storage.deleteObject).toHaveBeenCalledWith('artists/avatars/old-avatar.png')
    expect(h.cache.invalidate).toHaveBeenCalledWith('artists')
    expect(h.cache.invalidate).toHaveBeenCalledWith('search')
  })

  it('stores a background under its own folder and drops the old one', async () => {
    await h.service.uploadImage('artist-1', 'background', pngUpload(), input)

    expect(uploadedKey()).toMatch(/^artists\/backgrounds\/[0-9a-f-]{36}\.png$/)
    expect(lastData()).toMatchObject({ backgroundImage: `/static/${uploadedKey()}` })
    expect(lastData()).not.toHaveProperty('avatar')
    expect(h.storage.deleteObject).toHaveBeenCalledWith('artists/backgrounds/old-bg.png')
  })

  it('accepts an image of exactly 10 MiB', async () => {
    await h.service.uploadImage('artist-1', 'avatar', pngUpload(TEN_MIB), input)

    expect(h.storage.upload).toHaveBeenCalled()
  })

  it('rejects an image over 10 MiB', async () => {
    await expect(
      h.service.uploadImage('artist-1', 'avatar', pngUpload(TEN_MIB + 1), input),
    ).rejects.toBeInstanceOf(BadRequestException)
    expect(h.storage.upload).not.toHaveBeenCalled()
  })

  it('keeps a previous image this module did not upload', async () => {
    h.prisma.artist.findFirst.mockResolvedValue(
      profileRecord({ avatar: 'https://cdn.example/seeded.png' }) as never,
    )

    await h.service.uploadImage('artist-1', 'avatar', pngUpload(), input)

    expect(h.storage.deleteObject).not.toHaveBeenCalled()
  })

  it('removes the new upload and keeps the old image when the write fails', async () => {
    h.prisma.artist.updateManyAndReturn.mockResolvedValue([] as never)

    await expect(
      h.service.uploadImage('artist-1', 'avatar', pngUpload(), input),
    ).rejects.toBeInstanceOf(ConflictException)
    expect(h.storage.deleteObject).toHaveBeenCalledTimes(1)
    expect(h.storage.deleteObject).toHaveBeenCalledWith(uploadedKey())
    expect(h.cache.invalidate).not.toHaveBeenCalled()
  })
})

describe('ArtistProfileService.removeImage', () => {
  let h: ProfileServiceHarness

  beforeEach(() => {
    resetPrismaMock()
    h = makeProfileService()
    h.prisma.artist.updateManyAndReturn.mockResolvedValue([profileRecord()] as never)
  })

  const lastData = () => h.prisma.artist.updateManyAndReturn.mock.calls.at(-1)?.[0].data

  it('clears the avatar and deletes its file', async () => {
    h.prisma.artist.findFirst.mockResolvedValue(
      profileRecord({
        avatar: '/static/artists/avatars/old-avatar.png',
        backgroundImage: '/static/artists/backgrounds/old-bg.png',
      }) as never,
    )

    await expect(h.service.removeImage('artist-1', 'avatar', input)).resolves.toMatchObject({
      avatar: null,
    })
    expect(lastData()).toMatchObject({ avatar: null })
    expect(lastData()).not.toHaveProperty('backgroundImage')
    expect(h.storage.deleteObject).toHaveBeenCalledWith('artists/avatars/old-avatar.png')
    expect(h.cache.invalidate).toHaveBeenCalledWith('artists')
    expect(h.cache.invalidate).toHaveBeenCalledWith('search')
  })

  it('clears the background and deletes its file', async () => {
    h.prisma.artist.findFirst.mockResolvedValue(
      profileRecord({
        avatar: '/static/artists/avatars/old-avatar.png',
        backgroundImage: '/static/artists/backgrounds/old-bg.png',
      }) as never,
    )

    await h.service.removeImage('artist-1', 'background', input)

    expect(lastData()).toMatchObject({ backgroundImage: null })
    expect(lastData()).not.toHaveProperty('avatar')
    expect(h.storage.deleteObject).toHaveBeenCalledTimes(1)
    expect(h.storage.deleteObject).toHaveBeenCalledWith('artists/backgrounds/old-bg.png')
  })

  it('deletes nothing when there was no image', async () => {
    h.prisma.artist.findFirst.mockResolvedValue(profileRecord() as never)

    await h.service.removeImage('artist-1', 'avatar', input)

    expect(h.storage.deleteObject).not.toHaveBeenCalled()
  })
})
