import { describe, expect, it, jest } from '@jest/globals'
import { BadRequestException } from '@nestjs/common'
import {
  isPublicAssetKey,
  removePublicImage,
  storePublicImage,
  validatePublicImage,
} from './public-images'
import type { StorageService } from './storage.types'

const PNG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0, 0, 0, 0, 0, 0, 0, 0])
const JPEG = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0, 0, 0, 0, 0, 0, 0, 0])

const file = (buffer: Buffer, mimetype: string, size = buffer.length) =>
  ({ buffer, mimetype, size, fieldname: 'cover' }) as unknown as Express.Multer.File

const storageMock = () => {
  const upload = jest.fn().mockImplementation(async (key: unknown) => key as never)
  return { upload, storage: { upload } as unknown as StorageService }
}

describe('storePublicImage', () => {
  it('uploads the validated buffer under <folder>/<uuid><ext> and returns the file name', async () => {
    const { upload, storage } = storageMock()

    const name = await storePublicImage(storage, 'tracks/covers', file(PNG, 'image/png'))

    expect(name).toMatch(/^[0-9a-f-]{36}\.png$/)
    expect(upload).toHaveBeenCalledWith(`tracks/covers/${name}`, PNG, 'image/png')
  })

  it('rejects content that does not match the declared MIME type, uploading nothing', async () => {
    const { upload, storage } = storageMock()

    await expect(
      storePublicImage(storage, 'users/avatars', file(JPEG, 'image/png')),
    ).rejects.toThrow(BadRequestException)
    expect(upload).not.toHaveBeenCalled()
  })

  it('rejects an oversized image, uploading nothing', async () => {
    const { upload, storage } = storageMock()

    await expect(
      storePublicImage(storage, 'users/avatars', file(PNG, 'image/png', 99), { maxBytes: 10 }),
    ).rejects.toThrow(BadRequestException)
    expect(upload).not.toHaveBeenCalled()
  })
})

describe('isPublicAssetKey', () => {
  it.each(['tracks/covers/a-b.PNG', 'users/avatars/x.webp', 'artists/backgrounds/z.jpeg'])(
    'accepts %s',
    (key) => expect(isPublicAssetKey(key)).toBe(true),
  )
  it.each([
    '../x.png',
    'tracks/covers/../x.png',
    'tracks/t1/generations/g/cmaf/192.m4a',
    'users/avatars/a.svg',
    'users/avatars/.hidden.png',
    'users/avatars/a.png.svg',
    'x.png',
    '/x.png',
  ])('rejects %s', (key) => expect(isPublicAssetKey(key)).toBe(false))
})

describe('validatePublicImage', () => {
  it('accepts an image exactly at the size ceiling', () => {
    expect(validatePublicImage(file(PNG, 'image/png', 10), { maxBytes: 10 })).toBe('image/png')
  })

  it('applies no ceiling when none is given', () => {
    expect(validatePublicImage(file(PNG, 'image/png', 10_000_000))).toBe('image/png')
  })
})

describe('removePublicImage', () => {
  const deleteMock = () => {
    const deleteObject = jest.fn<StorageService['deleteObject']>(async () => undefined)
    return { deleteObject, storage: { deleteObject } as unknown as StorageService }
  }

  it('deletes <folder>/<name> for a plain image file name', async () => {
    const { deleteObject, storage } = deleteMock()

    await removePublicImage(storage, 'users/avatars', 'a.png')

    expect(deleteObject).toHaveBeenCalledWith('users/avatars/a.png')
  })

  it.each([null, undefined, '', '../../secrets.png', 'nested/a.png', 'a.svg'])(
    'deletes nothing for %p',
    async (name) => {
      const { deleteObject, storage } = deleteMock()

      await removePublicImage(storage, 'users/avatars', name)

      expect(deleteObject).not.toHaveBeenCalled()
    },
  )

  it('swallows a storage failure', async () => {
    const deleteObject = jest.fn(() => Promise.reject(new Error('gone')))
    const storage = { deleteObject } as unknown as StorageService

    await expect(removePublicImage(storage, 'users/avatars', 'a.png')).resolves.toBeUndefined()
  })
})
