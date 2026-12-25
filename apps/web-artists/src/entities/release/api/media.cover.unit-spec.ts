import { clientFetchClient } from '@shared/api/fetchClient'
import { uploadForm } from '@shared/api/uploadForm'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { removeCover, uploadCover } from './media'
import {
  coverFile,
  expectedUpdatedAt,
  foreignRelease,
  id,
  release,
  respond,
  staleRelease,
  uploaded,
} from './media.fixture'

vi.mock('@shared/api/uploadForm', () => ({ uploadForm: vi.fn() }))

const uploadMock = vi.mocked(uploadForm)
const UPLOAD_TIMEOUT_MS = 30 * 60_000
const cover = '/static/covers/a.png'

afterEach(() => {
  vi.restoreAllMocks()
  uploadMock.mockReset()
})

describe('uploadCover', () => {
  const UNCONFIRMED = 'release.error.coverUnconfirmed'
  const onProgress = vi.fn()
  const file = coverFile()
  const upload = () => uploadCover({ id, file, expectedUpdatedAt, onProgress })

  it('puts the cover with the version and returns the confirmed result', async () => {
    uploadMock.mockResolvedValue(uploaded(200, { release, cover }))
    const timeout = vi.spyOn(AbortSignal, 'timeout')

    await expect(upload()).resolves.toEqual({ release, cover })
    expect(uploadMock).toHaveBeenCalledWith({
      method: 'PUT',
      path: `/api/v1/artists/me/releases/${id}/cover`,
      form: expect.any(FormData),
      onProgress,
      signal: expect.any(AbortSignal),
    })
    expect(timeout).toHaveBeenCalledWith(UPLOAD_TIMEOUT_MS)
    const form = uploadMock.mock.calls[0]?.[0].form
    expect(form?.get('expectedUpdatedAt')).toBe(expectedUpdatedAt)
    expect(form?.get('cover')).toBeInstanceOf(File)
  })

  it('drops fields outside the contract from the result', async () => {
    uploadMock.mockResolvedValue(uploaded(200, { release, cover, extra: true }))
    await expect(upload()).resolves.toEqual({ release, cover })
  })

  it.each([
    ['a body off the contract', { release }],
    ['no cover', { release, cover: null }],
    ['a cover outside static storage', { release, cover: 'https://x/a.png' }],
    ['a path that only ends in static', { release, cover: 'a/static/' }],
    ['a release that did not advance', { release: staleRelease, cover }],
    ['another release', { release: foreignRelease, cover }],
  ])('does not confirm %s', async (_label, body) => {
    uploadMock.mockResolvedValue(uploaded(200, body))
    await expect(upload()).rejects.toThrow(UNCONFIRMED)
  })

  it.each([
    [413, 'release.error.fileTooLarge'],
    [400, 'release.error.coverInvalid'],
    [404, 'release.error.gone'],
    [500, UNCONFIRMED],
  ])('explains status %i', async (status, message) => {
    uploadMock.mockResolvedValue(uploaded(status, { message: 'failed' }))
    await expect(upload()).rejects.toThrow(message)
  })

  it('reports an unconfirmed upload when the request fails', async () => {
    uploadMock.mockRejectedValue(new Error('Upload failed'))
    await expect(upload()).rejects.toThrow(UNCONFIRMED)
  })
})

describe('removeCover', () => {
  const UNCONFIRMED = 'release.error.coverRemoveUnconfirmed'
  const remove = () => removeCover({ id, expectedUpdatedAt })

  it('deletes the cover and returns the confirmed result', async () => {
    const del = respond('DELETE', 200, { release, cover: null })
    await expect(remove()).resolves.toEqual({ release, cover: null })
    expect(del).toHaveBeenCalledWith('/api/v1/artists/me/releases/{id}/cover', {
      params: { path: { id } },
      body: { expectedUpdatedAt },
      signal: expect.any(AbortSignal),
    })
  })

  it.each([
    ['a body off the contract', { cover: null }],
    ['a cover that is still set', { release, cover }],
    ['a release that did not advance', { release: staleRelease, cover: null }],
  ])('does not confirm %s', async (_label, body) => {
    respond('DELETE', 200, body)
    await expect(remove()).rejects.toThrow(UNCONFIRMED)
  })

  it('explains a rejected removal', async () => {
    respond('DELETE', 400, undefined, { message: 'Bad request' })
    await expect(remove()).rejects.toThrow('release.error.coverRemoveInvalid')
  })

  it('reports an unconfirmed removal when the request fails', async () => {
    vi.spyOn(clientFetchClient, 'DELETE').mockRejectedValue(new Error('down'))
    await expect(remove()).rejects.toThrow(UNCONFIRMED)
  })
})
