import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { refreshToken } from './fetchClient'
import {
  FakeUploadRequest,
  installFakeUploadRequest,
  uploadRequest,
} from './uploadForm.fixture'

vi.mock('./fetchClient', () => ({
  apiBaseUrl: 'https://api.test',
  refreshToken: vi.fn(),
}))

const { uploadForm } = await import('./uploadForm')
const refreshMock = vi.mocked(refreshToken)

beforeEach(installFakeUploadRequest)
afterEach(() => {
  vi.unstubAllGlobals()
  vi.clearAllMocks()
})

const form = new FormData()

async function secondRequest() {
  await vi.waitFor(() => expect(FakeUploadRequest.instances).toHaveLength(2))
  return uploadRequest(1)
}

describe('uploadForm session refresh', () => {
  it('returns a non-401 answer without refreshing', async () => {
    const pending = uploadForm({ method: 'POST', path: '/x', form })
    uploadRequest(0).respond(403, { message: 'no' })

    await expect(pending).resolves.toEqual({
      status: 403,
      ok: false,
      data: { message: 'no' },
    })
    expect(refreshMock).not.toHaveBeenCalled()
    expect(FakeUploadRequest.instances).toHaveLength(1)
  })

  it('repeats the upload once after a successful refresh', async () => {
    refreshMock.mockResolvedValue(true)
    const onProgress = vi.fn()
    const pending = uploadForm({ method: 'PUT', path: '/x', form, onProgress })
    uploadRequest(0).progress(1, 2)
    uploadRequest(0).respond(401)

    const retry = await secondRequest()
    expect(onProgress).toHaveBeenLastCalledWith(0)
    expect(retry.method).toBe('PUT')
    expect(retry.body).toBe(form)
    retry.respond(200, { done: true })

    await expect(pending).resolves.toEqual({
      status: 200,
      ok: true,
      data: { done: true },
    })
    expect(refreshMock).toHaveBeenCalledTimes(1)
  })

  it('retries without a progress listener', async () => {
    refreshMock.mockResolvedValue(true)
    const pending = uploadForm({ method: 'POST', path: '/x', form })
    uploadRequest(0).respond(401)

    const retry = await secondRequest()
    retry.respond(204)
    await expect(pending).resolves.toMatchObject({ status: 204, ok: true })
  })

  it('returns the 401 answer when the refresh fails', async () => {
    refreshMock.mockResolvedValue(false)
    const pending = uploadForm({ method: 'POST', path: '/x', form })
    uploadRequest(0).respond(401, { message: 'expired' })

    await expect(pending).resolves.toEqual({
      status: 401,
      ok: false,
      data: { message: 'expired' },
    })
    expect(refreshMock).toHaveBeenCalledTimes(1)
    expect(FakeUploadRequest.instances).toHaveLength(1)
  })
})
