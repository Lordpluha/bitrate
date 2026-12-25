import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { installFakeUploadRequest, uploadRequest } from './uploadForm.fixture'

vi.mock('./fetchClient', () => ({
  apiBaseUrl: 'https://api.test',
  refreshToken: vi.fn(),
}))

const { uploadForm } = await import('./uploadForm')

beforeEach(installFakeUploadRequest)
afterEach(() => {
  vi.unstubAllGlobals()
  vi.clearAllMocks()
})

const form = new FormData()

describe('uploadForm request', () => {
  it('sends the form with the session cookie to the API address', async () => {
    const pending = uploadForm({ method: 'PUT', path: '/api/v1/cover', form })
    const request = uploadRequest(0)
    expect(request.method).toBe('PUT')
    expect(request.url).toBe('https://api.test/api/v1/cover')
    expect(request.withCredentials).toBe(true)
    expect(request.responseType).toBe('json')
    expect(request.body).toBe(form)

    request.respond(201, { id: 'cover' })
    await expect(pending).resolves.toEqual({
      status: 201,
      ok: true,
      data: { id: 'cover' },
    })
  })

  it.each([
    [199, false],
    [200, true],
    [299, true],
    [300, false],
    [404, false],
    [500, false],
  ])('treats HTTP %i as ok=%s', async (status, ok) => {
    const pending = uploadForm({ method: 'POST', path: '/x', form })
    uploadRequest(0).respond(status)
    await expect(pending).resolves.toMatchObject({ status, ok })
  })
})

describe('uploadForm progress', () => {
  it('reports the sent fraction of a measurable body', async () => {
    const onProgress = vi.fn()
    const pending = uploadForm({ method: 'POST', path: '/x', form, onProgress })
    uploadRequest(0).progress(25, 100)
    expect(onProgress).toHaveBeenCalledWith(0.25)

    uploadRequest(0).respond(200)
    await pending
  })

  it('stays silent while the body size is unknown', async () => {
    const onProgress = vi.fn()
    const pending = uploadForm({ method: 'POST', path: '/x', form, onProgress })
    uploadRequest(0).progress(25, 0, false)
    expect(onProgress).not.toHaveBeenCalled()

    uploadRequest(0).respond(200)
    await pending
  })

  it('tolerates progress without a listener', async () => {
    const pending = uploadForm({ method: 'POST', path: '/x', form })
    expect(() => uploadRequest(0).progress(1, 2)).not.toThrow()
    uploadRequest(0).respond(200)
    await expect(pending).resolves.toMatchObject({ ok: true })
  })
})

describe('uploadForm failures', () => {
  it('rejects when the network fails', async () => {
    const pending = uploadForm({ method: 'POST', path: '/x', form })
    uploadRequest(0).onerror?.()
    await expect(pending).rejects.toThrow('Upload failed')
  })

  it('rejects when the request is aborted', async () => {
    const pending = uploadForm({ method: 'POST', path: '/x', form })
    uploadRequest(0).onabort?.()
    await expect(pending).rejects.toThrow('Upload cancelled')
  })

  it('does not send when the signal is already aborted', async () => {
    const controller = new AbortController()
    controller.abort()
    const pending = uploadForm({
      method: 'POST',
      path: '/x',
      form,
      signal: controller.signal,
    })
    await expect(pending).rejects.toThrow('Upload cancelled')
    expect(uploadRequest(0).sent).toBe(false)
  })

  it('aborts the running request when the signal fires', async () => {
    const controller = new AbortController()
    const pending = uploadForm({
      method: 'POST',
      path: '/x',
      form,
      signal: controller.signal,
    })
    expect(uploadRequest(0).sent).toBe(true)

    controller.abort()
    expect(uploadRequest(0).abort).toHaveBeenCalledTimes(1)
    await expect(pending).rejects.toThrow('Upload cancelled')
  })
})
