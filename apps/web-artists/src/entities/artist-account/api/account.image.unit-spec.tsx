import { clientFetchClient } from '@shared/api/fetchClient'
import { type UploadFormOptions, uploadForm } from '@shared/api/uploadForm'
import { waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { type ProfileImageRequest, useProfileImage } from './account'
import {
  artistId,
  expectedUpdatedAt,
  failNetwork,
  profileKey,
  renderAccountHook,
  respond,
  savedProfile,
} from './account.fixture'

vi.mock('@shared/api/uploadForm', () => ({ uploadForm: vi.fn() }))

const uploadMock = vi.mocked(uploadForm)
const UPLOAD_TIMEOUT_MS = 5 * 60_000

afterEach(() => {
  vi.restoreAllMocks()
  uploadMock.mockReset()
})

async function sendImage(request: ProfileImageRequest) {
  const rendered = renderAccountHook(() => useProfileImage(artistId))
  rendered.result.current.mutate(request)
  // An idle mutation is not pending either, so wait for an outcome instead.
  await waitFor(() =>
    expect(['success', 'error']).toContain(rendered.result.current.status),
  )
  return rendered
}

const errorOf = async (request: ProfileImageRequest) =>
  (await sendImage(request)).result.current.error?.message

describe('useProfileImage, removing an image', () => {
  const removal: ProfileImageRequest = {
    kind: 'background',
    file: null,
    expectedUpdatedAt,
  }

  it('deletes that image kind and caches the newer profile', async () => {
    respond('DELETE', 200, savedProfile)
    const { result, queryClient } = await sendImage(removal)

    expect(result.current.data).toEqual(savedProfile)
    expect(queryClient.getQueryData(profileKey)).toEqual(savedProfile)
    expect(uploadMock).not.toHaveBeenCalled()
    expect(clientFetchClient.DELETE).toHaveBeenCalledWith(
      '/api/v1/artists/me/profile/{kind}',
      {
        params: { path: { kind: 'background' } },
        body: { expectedUpdatedAt },
        signal: expect.any(AbortSignal),
      },
    )
  })

  it('reports a lost request as unconfirmed', async () => {
    failNetwork('DELETE')
    expect(await errorOf(removal)).toBe('profile.error.imageUnconfirmed')
  })

  it('uses image messages for a rejected removal', async () => {
    respond('DELETE', 400, { message: 'Bad request' })
    expect(await errorOf(removal)).toBe('profile.error.imageInvalid')
  })

  it('does not confirm a removal whose version did not advance', async () => {
    respond('DELETE', 200, { ...savedProfile, updatedAt: expectedUpdatedAt })
    expect(await errorOf(removal)).toBe('profile.error.imageUnconfirmed')
  })
})

describe('useProfileImage, uploading an image', () => {
  const file = new File(['avatar'], 'avatar.png', { type: 'image/png' })
  const onProgress = vi.fn()
  const upload: ProfileImageRequest = {
    kind: 'avatar',
    file,
    expectedUpdatedAt,
    onProgress,
  }

  it('uploads the file with its version and caches the newer profile', async () => {
    const timeout = vi.spyOn(AbortSignal, 'timeout')
    uploadMock.mockResolvedValue({ status: 200, ok: true, data: savedProfile })
    const { result, queryClient } = await sendImage(upload)

    expect(result.current.data).toEqual(savedProfile)
    expect(queryClient.getQueryData(profileKey)).toEqual(savedProfile)
    expect(uploadMock).toHaveBeenCalledOnce()
    const options = uploadMock.mock.calls[0]?.[0] as UploadFormOptions
    expect(options).toMatchObject({
      method: 'PUT',
      path: '/api/v1/artists/me/profile/avatar',
      onProgress,
      signal: expect.any(AbortSignal),
    })
    expect(options.form.get('expectedUpdatedAt')).toBe(expectedUpdatedAt)
    expect(options.form.get('image')).toHaveProperty('name', 'avatar.png')
    expect(timeout).toHaveBeenCalledWith(UPLOAD_TIMEOUT_MS)
  })

  it('reports a lost upload as unconfirmed', async () => {
    uploadMock.mockRejectedValue(new Error('Upload failed'))
    expect(await errorOf(upload)).toBe('profile.error.imageUnconfirmed')
  })

  it('reports an oversized file as invalid', async () => {
    uploadMock.mockResolvedValue({
      status: 413,
      ok: false,
      data: savedProfile,
    })
    expect(await errorOf(upload)).toBe('profile.error.imageInvalid')
  })

  it('does not confirm an upload that failed on the server', async () => {
    uploadMock.mockResolvedValue({ status: 500, ok: false, data: savedProfile })
    expect(await errorOf(upload)).toBe('profile.error.imageUnconfirmed')
  })
})
